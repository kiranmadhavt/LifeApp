import MapKit
import SwiftUI
import UIKit

struct HomeView: View {
    @EnvironmentObject private var store: TaskStore
    @State private var selectedTab = 0
    @State private var showingNewTask = false
    @State private var statusMessage: String?

    var body: some View {
        TabView(selection: $selectedTab) {
            today.tabItem { Label("Today", systemImage: "sun.max") }.tag(0)
            plan.tabItem { Label("Plan", systemImage: "checklist") }.tag(1)
            places.tabItem { Label("Places", systemImage: "map") }.tag(2)
        }
        .sheet(isPresented: $showingNewTask) { NewTaskView() }
        .alert("LifeApp", isPresented: Binding(get: { statusMessage != nil }, set: { if !$0 { statusMessage = nil } })) {
            Button("OK", role: .cancel) { statusMessage = nil }
        } message: { Text(statusMessage ?? "") }
    }

    private var today: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(Date.now.formatted(.dateTime.weekday(.wide).month(.wide).day()).uppercased())
                            .font(.caption.weight(.semibold)).tracking(1.2).foregroundStyle(.secondary)
                        Text("Make today count.").font(.largeTitle.bold())
                    }
                    HStack(spacing: 12) {
                        summaryCard(title: "To do", value: "\(store.todayTasks.filter { !$0.isComplete }.count)", icon: "circle.grid.2x2")
                        summaryCard(title: "Done", value: "\(store.todayTasks.filter(\.isComplete).count)", icon: "checkmark.circle")
                    }
                    HealthActivityCard()
                    HStack {
                        Text("Your day").font(.title2.bold())
                        Spacer()
                        Button("Add") { showingNewTask = true }.font(.subheadline.weight(.semibold))
                    }
                    if store.todayTasks.isEmpty {
                        ContentUnavailableView("A fresh start", systemImage: "sparkles", description: Text("Add a task or reminder to shape your day."))
                    } else {
                        VStack(spacing: 0) {
                            ForEach(store.todayTasks) { task in
                                taskRow(task)
                                if task.id != store.todayTasks.last?.id { Divider().padding(.leading, 46) }
                            }
                        }
                        .padding(.horizontal, 14)
                        .background(.background, in: RoundedRectangle(cornerRadius: 18))
                    }
                    Button { openCalendar() } label: {
                        Label("Open Apple Calendar", systemImage: "calendar").frame(maxWidth: .infinity).padding()
                    }
                    .buttonStyle(.bordered)
                }
                .padding(20)
            }
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationTitle("LifeApp").navigationBarTitleDisplayMode(.inline)
        }
    }

    private var plan: some View {
        NavigationStack {
            List {
                Section("UP NEXT") {
                    if store.tasks.isEmpty {
                        Text("Your plans will appear here.").foregroundStyle(.secondary)
                    } else {
                        ForEach(store.tasks) { task in taskRow(task) }
                    }
                }
            }
            .navigationTitle("Plan")
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button { showingNewTask = true } label: { Image(systemName: "plus") } } }
        }
    }

    private var places: some View {
        NavigationStack {
            PlacesView()
                .navigationTitle("Places")
        }
    }

    private func summaryCard(title: String, value: String, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            Image(systemName: icon).font(.title3).foregroundStyle(.tint)
            Text(value).font(.system(size: 30, weight: .bold, design: .rounded))
            Text(title).font(.subheadline).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading).padding(16)
        .background(.background, in: RoundedRectangle(cornerRadius: 18))
    }

    private func taskRow(_ task: LifeTask) -> some View {
        HStack(spacing: 12) {
            Button { store.toggle(task) } label: {
                Image(systemName: task.isComplete ? "checkmark.circle.fill" : "circle")
                    .font(.title3).foregroundStyle(task.isComplete ? .tint : .secondary)
            }.buttonStyle(.plain)
            VStack(alignment: .leading, spacing: 4) {
                Text(task.title).strikethrough(task.isComplete).foregroundStyle(task.isComplete ? .secondary : .primary)
                if let date = task.dueDate { Text(date.formatted(date: .omitted, time: .shortened)).font(.caption).foregroundStyle(.secondary) }
            }
            Spacer()
            if task.dueDate != nil {
                Button { addToCalendar(task) } label: { Image(systemName: "calendar.badge.plus").foregroundStyle(.secondary) }
                    .buttonStyle(.plain).accessibilityLabel("Add \(task.title) to calendar")
            }
        }
        .padding(.vertical, 12)
    }

    private func addToCalendar(_ task: LifeTask) {
        Task {
            do { try await CalendarService.add(task); statusMessage = "Added to Apple Calendar." }
            catch { statusMessage = "Calendar access was not granted, or the event could not be saved." }
        }
    }

    private func openCalendar() {
        guard let url = URL(string: "calshow:") else { return }
        UIApplication.shared.open(url)
    }
}

private struct NewTaskView: View {
    @EnvironmentObject private var store: TaskStore
    @Environment(\.dismiss) private var dismiss
    @State private var title = ""
    @State private var addReminder = false
    @State private var dueDate = Calendar.current.date(byAdding: .hour, value: 1, to: Date()) ?? Date()

    var body: some View {
        NavigationStack {
            Form {
                Section("Task") { TextField("What do you want to do?", text: $title) }
                Section {
                    Toggle("Add a reminder", isOn: $addReminder)
                    if addReminder { DatePicker("Remind me", selection: $dueDate, in: Date()..., displayedComponents: [.date, .hourAndMinute]) }
                } footer: {
                    Text("Reminders are stored on this iPhone and use Apple notifications.")
                }
            }
            .navigationTitle("New task")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { store.add(title: title, dueDate: addReminder ? dueDate : nil); dismiss() }
                        .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }
}

private struct PlacesView: View {
    @State private var query = ""
    @State private var region = MKCoordinateRegion(center: CLLocationCoordinate2D(latitude: 17.385, longitude: 78.4867), span: MKCoordinateSpan(latitudeDelta: 0.12, longitudeDelta: 0.12))
    @State private var places: [MKMapItem] = []
    @State private var isSearching = false
    @State private var errorMessage: String?

    var body: some View {
        VStack(spacing: 12) {
            HStack {
                Image(systemName: "magnifyingglass").foregroundStyle(.secondary)
                TextField("Search places", text: $query).submitLabel(.search).onSubmit { search() }
                if isSearching { ProgressView() }
                else { Button("Search", action: search).disabled(query.trimmingCharacters(in: .whitespaces).isEmpty) }
            }
            .padding(12).background(Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14)).padding(.horizontal)
            Map(initialPosition: .region(region)) {
                ForEach(places, id: \.self) { place in
                    if let coordinate = place.placemark.location?.coordinate {
                        Marker(place.name ?? "Place", coordinate: coordinate)
                    }
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: 18)).padding(.horizontal)
            if let errorMessage { Text(errorMessage).font(.footnote).foregroundStyle(.secondary).padding(.horizontal) }
            if !places.isEmpty {
                List(places, id: \.self) { place in
                    Button { place.openInMaps() } label: {
                        VStack(alignment: .leading) {
                            Text(place.name ?? "Place").foregroundStyle(.primary)
                            Text(place.placemark.title ?? "Open in Maps").font(.caption).foregroundStyle(.secondary)
                        }
                    }
                }.listStyle(.plain)
            } else {
                ContentUnavailableView("Find somewhere", systemImage: "map", description: Text("Search nearby places, then open directions in Apple Maps."))
            }
        }
        .padding(.top, 8).background(Color(uiColor: .systemGroupedBackground))
    }

    private func search() {
        let text = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        isSearching = true
        errorMessage = nil
        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = text
        request.region = region
        Task {
            defer { isSearching = false }
            do {
                let response = try await MKLocalSearch(request: request).start()
                places = response.mapItems
                if let first = places.first?.placemark.coordinate {
                    region = MKCoordinateRegion(center: first, span: MKCoordinateSpan(latitudeDelta: 0.04, longitudeDelta: 0.04))
                }
                if places.isEmpty { errorMessage = "No places found. Try a broader search." }
            } catch { errorMessage = "Search failed. Check your connection and try again." }
        }
    }
}

