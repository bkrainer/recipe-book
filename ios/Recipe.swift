import Foundation
import SwiftData

@Model
final class Recipe {
    var title: String
    var recipeDescription: String
    var sourceURL: String
    var imageURL: String
    var ingredients: [String]
    var steps: [String]
    var servings: Int
    var prepMinutes: Int
    var cookMinutes: Int
    var createdAt: Date

    init(
        title: String,
        description: String = "",
        sourceURL: String,
        imageURL: String = "",
        ingredients: [String],
        steps: [String],
        servings: Int = 4,
        prepMinutes: Int = 0,
        cookMinutes: Int = 0
    ) {
        self.title = title
        self.recipeDescription = description
        self.sourceURL = sourceURL
        self.imageURL = imageURL
        self.ingredients = ingredients
        self.steps = steps
        self.servings = max(servings, 1)
        self.prepMinutes = max(prepMinutes, 0)
        self.cookMinutes = max(cookMinutes, 0)
        self.createdAt = Date()
    }
}
