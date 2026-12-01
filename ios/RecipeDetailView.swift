import SwiftUI

struct RecipeDetailView: View {
    let recipe: Recipe
    @State private var servings: Int

    init(recipe: Recipe) {
        self.recipe = recipe
        _servings = State(initialValue: recipe.servings)
    }

    private var scale: Double {
        Double(servings) / Double(max(recipe.servings, 1))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if !recipe.imageURL.isEmpty, let imageURL = URL(string: recipe.imageURL) {
                    AsyncImage(url: imageURL) { phase in
                        switch phase {
                        case .success(let image):
                            image
                                .resizable()
                                .scaledToFill()
                                .frame(height: 220)
                                .clipped()
                        case .failure:
                            ZStack {
                                Color.gray.opacity(0.12)
                                Image(systemName: "photo")
                                    .font(.largeTitle)
                                    .foregroundStyle(.secondary)
                            }
                            .frame(height: 220)
                        default:
                            ProgressView()
                                .frame(height: 220)
                        }
                    }
                }

                VStack(alignment: .leading, spacing: 8) {
                    Text(recipe.title)
                        .font(.largeTitle.bold())

                    if !recipe.recipeDescription.isEmpty {
                        Text(recipe.recipeDescription)
                            .foregroundStyle(.secondary)
                    }

                    HStack(spacing: 16) {
                        if recipe.prepMinutes > 0 {
                            Label("\(recipe.prepMinutes) min prep", systemImage: "clock")
                        }
                        if recipe.cookMinutes > 0 {
                            Label("\(recipe.cookMinutes) min cook", systemImage: "flame")
                        }
                    }
                    .font(.caption)
                    .foregroundStyle(.secondary)

                    Stepper("\(servings) servings", value: $servings, in: 1...99)
                }

                if !recipe.ingredients.isEmpty {
                    Text("Ingredients")
                        .font(.title2.bold())
                    ForEach(recipe.ingredients, id: \.self) { ingredient in
                        HStack(alignment: .firstTextBaseline, spacing: 10) {
                            Image(systemName: "circle.fill")
                                .font(.system(size: 5))
                            Text(Self.scaled(ingredient, by: scale))
                        }
                    }
                }

                if !recipe.steps.isEmpty {
                    Divider()
                    Text("Instructions")
                        .font(.title2.bold())
                    ForEach(Array(recipe.steps.enumerated()), id: \.offset) { index, step in
                        HStack(alignment: .firstTextBaseline, spacing: 10) {
                            Text("\(index + 1).")
                                .bold()
                            Text(step)
                        }
                    }
                }

                if !recipe.sourceURL.isEmpty, let source = URL(string: recipe.sourceURL) {
                    Divider()
                    Link("View original recipe", destination: source)
                }
            }
            .padding()
        }
        .navigationTitle("Recipe")
        .navigationBarTitleDisplayMode(.inline)
    }

    /// Scales a leading number, e.g. "1 1/2 cups flour" at 2x becomes "3 cups flour".
    private static func scaled(_ ingredient: String, by factor: Double) -> String {
        guard abs(factor - 1) > 0.001 else { return ingredient }

        let tokens = ingredient.split(separator: " ", omittingEmptySubsequences: true)

        func number(_ token: Substring) -> Double? {
            if token.contains("/") {
                let parts = token.split(separator: "/")
                guard parts.count == 2,
                      let numerator = Double(parts[0]),
                      let denominator = Double(parts[1]),
                      denominator != 0
                else { return nil }
                return numerator / denominator
            }
            return Double(token.replacingOccurrences(of: ",", with: "."))
        }

        guard let first = tokens.first, var amount = number(first) else { return ingredient }
        var consumed = 1
        if tokens.count > 1, tokens[1].contains("/"), let fraction = number(tokens[1]) {
            amount += fraction
            consumed = 2
        }

        amount *= factor
        let rest = tokens.dropFirst(consumed).joined(separator: " ")
        return format(amount) + (rest.isEmpty ? "" : " " + rest)
    }

    private static func format(_ value: Double) -> String {
        let rounded = (value * 4).rounded() / 4
        if rounded == floor(rounded) { return String(Int(rounded)) }

        let whole = Int(floor(rounded))
        let fraction: String
        switch rounded - Double(whole) {
        case 0.25: fraction = "1/4"
        case 0.5: fraction = "1/2"
        case 0.75: fraction = "3/4"
        default: return String(format: "%.1f", rounded)
        }
        return whole == 0 ? fraction : "\(whole) \(fraction)"
    }
}
