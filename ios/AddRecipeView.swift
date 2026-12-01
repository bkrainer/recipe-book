import SwiftUI
import SwiftData

struct AddRecipeView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss

    @State private var urlString = ""
    @State private var parsed: ParsedRecipe?
    @State private var errorMessage = ""
    @State private var isLoading = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Recipe URL") {
                    TextField("https://example.com/recipe", text: $urlString)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.URL)
                        .autocorrectionDisabled()

                    Button {
                        Task { await load() }
                    } label: {
                        if isLoading {
                            ProgressView()
                        } else {
                            Label("Fetch recipe", systemImage: "arrow.down.doc")
                        }
                    }
                    .disabled(isLoading || urlString.trimmingCharacters(in: .whitespaces).isEmpty)
                }

                if !errorMessage.isEmpty {
                    Section {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                    }
                }

                if let parsed {
                    Section("Preview") {
                        Text(parsed.title)
                            .font(.headline)
                        if !parsed.description.isEmpty {
                            Text(parsed.description)
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                                .lineLimit(3)
                        }
                        Label(
                            "\(parsed.ingredients.count) ingredients · \(parsed.steps.count) steps",
                            systemImage: "list.bullet"
                        )
                        if parsed.ingredients.isEmpty || parsed.steps.isEmpty {
                            Text("This site may not provide full recipe details.")
                                .font(.footnote)
                                .foregroundStyle(.orange)
                        }
                    }

                    Section {
                        Button("Save recipe") { save(parsed) }
                    }
                }
            }
            .navigationTitle("New Recipe")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
    }

    private func load() async {
        isLoading = true
        errorMessage = ""
        parsed = nil
        defer { isLoading = false }

        guard let url = RecipeFetcher.normalize(urlString) else {
            errorMessage = "That doesn't look like a valid URL."
            return
        }

        do {
            let html = try await RecipeFetcher.fetch(url)
            parsed = try RecipeParser.parse(html: html, pageURL: url)
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func save(_ value: ParsedRecipe) {
        let recipe = Recipe(
            title: value.title,
            description: value.description,
            sourceURL: value.sourceURL,
            imageURL: value.imageURL,
            ingredients: value.ingredients,
            steps: value.steps,
            servings: value.servings,
            prepMinutes: value.prepMinutes,
            cookMinutes: value.cookMinutes
        )
        modelContext.insert(recipe)
        dismiss()
    }
}
