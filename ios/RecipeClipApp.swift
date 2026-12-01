import SwiftUI
import SwiftData

@main
struct RecipeClipApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .modelContainer(for: Recipe.self)
    }
}
