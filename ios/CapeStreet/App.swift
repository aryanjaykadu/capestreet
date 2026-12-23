import SwiftUI

@main
struct CapeStreetApp: App {
    @State private var game = Game()

    var body: some Scene {
        WindowGroup {
            Root(game: game)
                .onOpenURL { url in game.follow(url) }
        }
    }
}
