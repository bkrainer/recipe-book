import Foundation

struct ParsedRecipe {
    var title: String
    var description: String
    var sourceURL: String
    var imageURL: String
    var ingredients: [String]
    var steps: [String]
    var servings: Int
    var prepMinutes: Int
    var cookMinutes: Int
}

enum RecipeParserError: LocalizedError {
    case recipeNotFound

    var errorDescription: String? {
        "No Recipe data found on that page. Try a different recipe site."
    }
}

/// Reads the structured Recipe data that most recipe sites embed in their HTML
/// as JSON-LD (`<script type="application/ld+json">`), and ignores the prose.
enum RecipeParser {
    static func parse(html: String, pageURL: URL) throws -> ParsedRecipe {
        for block in jsonLDBlocks(in: html) {
            guard let data = block.data(using: .utf8),
                  let json = try? JSONSerialization.jsonObject(with: data),
                  let recipe = findRecipe(in: json)
            else { continue }

            return ParsedRecipe(
                title: string(recipe["name"]) ?? "Untitled recipe",
                description: string(recipe["description"]) ?? "",
                sourceURL: string(recipe["url"]) ?? pageURL.absoluteString,
                imageURL: imageURL(from: recipe["image"]) ?? "",
                ingredients: strings(recipe["recipeIngredient"]),
                steps: instructions(from: recipe["recipeInstructions"]),
                servings: servings(from: recipe["recipeYield"]),
                prepMinutes: minutes(from: recipe["prepTime"]),
                cookMinutes: minutes(from: recipe["cookTime"])
            )
        }

        throw RecipeParserError.recipeNotFound
    }

    // MARK: - Finding the JSON-LD blocks

    private static func jsonLDBlocks(in html: String) -> [String] {
        let pattern = #"<script[^>]*type\s*=\s*["']application/ld\+json["'][^>]*>(.*?)</script>"#
        guard let regex = try? NSRegularExpression(
            pattern: pattern,
            options: [.caseInsensitive, .dotMatchesLineSeparators]
        ) else { return [] }

        let range = NSRange(html.startIndex..., in: html)
        return regex.matches(in: html, range: range).compactMap { match in
            guard let r = Range(match.range(at: 1), in: html) else { return nil }
            return String(html[r]).trimmingCharacters(in: .whitespacesAndNewlines)
        }
    }

    /// Recipe data can be at the top level, inside an array, or nested in @graph.
    private static func findRecipe(in value: Any) -> [String: Any]? {
        if let dict = value as? [String: Any] {
            if isRecipe(dict) { return dict }
            for nested in dict.values {
                if let found = findRecipe(in: nested) { return found }
            }
        } else if let array = value as? [Any] {
            for item in array {
                if let found = findRecipe(in: item) { return found }
            }
        }
        return nil
    }

    private static func isRecipe(_ dict: [String: Any]) -> Bool {
        func matches(_ value: Any?) -> Bool {
            if let text = value as? String {
                return text.caseInsensitiveCompare("Recipe") == .orderedSame
            }
            if let list = value as? [Any] {
                return list.contains { matches($0) }
            }
            return false
        }
        return matches(dict["@type"])
    }

    // MARK: - Reading individual fields

    private static func string(_ value: Any?) -> String? {
        if let text = value as? String { return text }
        if let number = value as? NSNumber { return number.stringValue }
        return nil
    }

    private static func strings(_ value: Any?) -> [String] {
        let raw: [String]
        if let single = string(value) {
            raw = [single]
        } else if let list = value as? [Any] {
            raw = list.compactMap { string($0) }
        } else {
            raw = []
        }
        return raw.map(clean).filter { !$0.isEmpty }
    }

    private static func imageURL(from value: Any?) -> String? {
        if let text = string(value) { return text }
        if let dict = value as? [String: Any] { return string(dict["url"]) }
        if let list = value as? [Any] { return list.first.flatMap(imageURL(from:)) }
        return nil
    }

    private static func instructions(from value: Any?) -> [String] {
        if let text = string(value) {
            return text.components(separatedBy: .newlines).map(clean).filter { !$0.isEmpty }
        }
        if let list = value as? [Any] {
            return list.compactMap { item in
                if let text = string(item) {
                    let result = clean(text)
                    return result.isEmpty ? nil : result
                }
                if let dict = item as? [String: Any] {
                    let text = string(dict["text"]) ?? string(dict["name"]) ?? ""
                    let result = clean(text)
                    return result.isEmpty ? nil : result
                }
                return nil
            }
        }
        return []
    }

    private static func servings(from value: Any?) -> Int {
        if let number = value as? NSNumber { return max(number.intValue, 1) }
        if let text = string(value) {
            let digits = text.components(separatedBy: CharacterSet.decimalDigits.inverted)
                .compactMap(Int.init)
            if let first = digits.first { return max(first, 1) }
        }
        if let list = value as? [Any], let first = list.first {
            return servings(from: first)
        }
        return 1
    }

    private static func minutes(from value: Any?) -> Int {
        guard let text = string(value) else { return 0 }
        let upper = text.uppercased()
        var total = 0
        if let hours = numberBefore(unit: "H", in: upper) { total += hours * 60 }
        if let mins = numberBefore(unit: "M", in: upper) { total += mins }
        if total > 0 { return total }

        let digits = text.components(separatedBy: CharacterSet.decimalDigits.inverted)
            .compactMap(Int.init)
        return digits.first ?? 0
    }

    private static func numberBefore(unit: String, in text: String) -> Int? {
        let pattern = "(\\d+)\\s*\(unit)"
        guard let regex = try? NSRegularExpression(pattern: pattern),
              let match = regex.firstMatch(in: text, range: NSRange(text.startIndex..., in: text)),
              let range = Range(match.range(at: 1), in: text)
        else { return nil }
        return Int(text[range])
    }

    private static func clean(_ text: String) -> String {
        var result = text
        result = result.replacingOccurrences(of: "<[^>]*>", with: " ", options: .regularExpression)
        result = result.replacingOccurrences(of: "&nbsp;", with: " ")
        result = result.replacingOccurrences(of: "&amp;", with: "&")
        result = result.replacingOccurrences(of: "&lt;", with: "<")
        result = result.replacingOccurrences(of: "&gt;", with: ">")
        result = result.replacingOccurrences(of: "&quot;", with: "\"")
        result = result.replacingOccurrences(of: "&#39;", with: "'")
        result = result.replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
        return result.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
