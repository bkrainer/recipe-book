# RecipeClip — iPhone app (v1)

Paste a recipe URL, keep the useful parts (title, ingredients, steps, times, servings,
photo), and skip the life story and the ads. Everything is stored on the device with
SwiftData.

## 1. Install Xcode (needed to build an iPhone app)

1. Open the **App Store**, search for **Xcode**, and install it (~7 GB, can take a while).
2. Open Xcode once, agree to the license, and let it install any extra components.
3. You do **not** need a paid Apple Developer account for the simulator. To run on your
   own iPhone, sign in with your Apple ID in Xcode → Settings → Accounts and select your
   Personal Team when prompted.

## 2. Create the Xcode project

1. **File → New → Project… → iOS → App**, then click Next.
2. Fill in:
   - Product Name: `RecipeClip`
   - Team: None (or your Personal Team)
   - Organization Identifier: `com.yourname.recipeclip`
   - Interface: **SwiftUI**
   - Language: **Swift**
   - Storage: **None** (we supply our own SwiftData setup)
   - Include Tests: unchecked
3. Save it somewhere convenient, e.g. `~/Documents/RecipeClipApp`.

## 3. Add the code

In Xcode's left-hand Project Navigator:

1. Delete the default `ContentView.swift` (move to trash).
2. Drag these files from this folder into the project navigator, with
   **Copy items if needed** checked and the RecipeClip target selected:
   - `Recipe.swift`
   - `RecipeParser.swift`
   - `RecipeFetcher.swift`
   - `AddRecipeView.swift`
   - `RecipeDetailView.swift`
   - `ContentView.swift`
3. Replace the contents of the generated `RecipeClipApp.swift` with the copy in this folder.
4. Select the project in the navigator → **Targets → RecipeClip → General → Deployment Info**
   and set **iOS 17** or later.

## 4. Run it

Pick an iPhone simulator in the device menu (e.g. iPhone 17 Pro) and press **⌘R**.
Tap **+**, paste a recipe URL, tap **Fetch recipe**, check the preview, then **Save recipe**.

Good test URLs are large recipe sites that embed `schema.org Recipe` markup, which most
of them do. A site without that markup will show "No Recipe data found" — that's the
main limitation of v1.

## Ideas for v2

- Share extension: tap Share in Safari → "Add to RecipeClip" instead of copying a URL.
- Offline preview of the original page with WKWebView.
- Grocery list built from the ingredients of several recipes.
- Cook mode: large text, keep screen awake, check off steps one at a time.
- Better parsing fallback for sites without JSON-LD (microdata or readability-style heuristics).
