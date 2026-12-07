import SwiftUI

@main
struct LifeApp: App {
    @StateObject private var tasks = TaskStore()

    var body: some Scene {
        WindowGroup {
            HomeView()
                .environmentObject(tasks)
                .tint(Color(red: 0.25, green: 0.43, blue: 0.37))
        }
    }
}

