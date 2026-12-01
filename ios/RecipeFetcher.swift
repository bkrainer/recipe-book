import Foundation

enum RecipeFetchError: LocalizedError {
    case badResponse(Int)
    case emptyPage

    var errorDescription: String? {
        switch self {
        case .badResponse(let code):
            "That site returned HTTP \(code)."
        case .emptyPage:
            "The page came back empty."
        }
    }
}

enum RecipeFetcher {
    /// Adds https:// when the user pastes just "example.com/recipe".
    static func normalize(_ input: String) -> URL? {
        let trimmed = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }
        if let url = URL(string: trimmed), url.scheme != nil { return url }
        return URL(string: "https://" + trimmed)
    }

    static func fetch(_ url: URL) async throws -> String {
        var request = URLRequest(url: url)
        request.setValue(
            "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
            forHTTPHeaderField: "User-Agent"
        )
        request.setValue("text/html,application/xhtml+xml", forHTTPHeaderField: "Accept")

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw RecipeFetchError.badResponse(-1)
        }
        guard (200..<300).contains(http.statusCode) else {
            throw RecipeFetchError.badResponse(http.statusCode)
        }

        let html = String(data: data, encoding: .utf8)
            ?? String(data: data, encoding: .isoLatin1)
            ?? ""
        guard !html.isEmpty else { throw RecipeFetchError.emptyPage }
        return html
    }
}
