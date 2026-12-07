import SwiftUI

@main
struct LifeApp: App {
    @StateObject private var tasks = TaskStore()
    @StateObject private var health = HealthActivityStore()

    var body: some Scene {
        WindowGroup {
            HomeView()
                .environmentObject(tasks)
                .environmentObject(health)
                .tint(Color(red: 0.25, green: 0.43, blue: 0.37))
        }
    }
}

