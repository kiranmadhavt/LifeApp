import Foundation
import Combine

struct LifeTask: Codable, Identifiable, Equatable {
    var id: UUID = UUID()
    var title: String
    var dueDate: Date?
    var isComplete = false
}

@MainActor
final class TaskStore: ObservableObject {
    @Published private(set) var tasks: [LifeTask] = []
    private let storageKey = "lifeapp.tasks.v1"

    init() { load() }

    var todayTasks: [LifeTask] {
        tasks.filter { task in
            guard let date = task.dueDate else { return true }
            return Calendar.current.isDateInToday(date)
        }
    }

    func add(title: String, dueDate: Date?) {
        let task = LifeTask(title: title.trimmingCharacters(in: .whitespacesAndNewlines), dueDate: dueDate)
        guard !task.title.isEmpty else { return }
        tasks.insert(task, at: 0)
        save()
        if let dueDate { Task { await ReminderService.schedule(for: task, at: dueDate) } }
    }

    func toggle(_ task: LifeTask) {
        guard let index = tasks.firstIndex(where: { $0.id == task.id }) else { return }
        tasks[index].isComplete.toggle()
        save()
        if tasks[index].isComplete { ReminderService.cancel(taskID: task.id) }
    }

    private func load() {
        guard let data = UserDefaults.standard.data(forKey: storageKey),
              let saved = try? JSONDecoder().decode([LifeTask].self, from: data) else { return }
        tasks = saved
    }

    private func save() {
        guard let data = try? JSONEncoder().encode(tasks) else { return }
        UserDefaults.standard.set(data, forKey: storageKey)
    }
}

