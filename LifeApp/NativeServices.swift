import EventKit
import Foundation
import UserNotifications

enum ReminderService {
    static func schedule(for task: LifeTask, at date: Date) async {
        guard date > Date() else { return }
        let center = UNUserNotificationCenter.current()
        let allowed = (try? await center.requestAuthorization(options: [.alert, .sound, .badge])) ?? false
        guard allowed else { return }

        let content = UNMutableNotificationContent()
        content.title = "LifeApp reminder"
        content.body = task.title
        content.sound = .default
        let components = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: date)
        let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
        center.add(UNNotificationRequest(identifier: task.id.uuidString, content: content, trigger: trigger))
    }

    static func cancel(taskID: UUID) {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [taskID.uuidString])
    }
}

enum CalendarService {
    static func add(_ task: LifeTask) async throws {
        let store = EKEventStore()
        try await store.requestFullAccessToEvents()
        let event = EKEvent(eventStore: store)
        event.title = task.title
        event.startDate = task.dueDate ?? Date()
        event.endDate = event.startDate.addingTimeInterval(30 * 60)
        event.calendar = store.defaultCalendarForNewEvents
        try store.save(event, span: .thisEvent)
    }
}

