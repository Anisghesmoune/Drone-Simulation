type EventObserver<TEvent> = (event: TEvent) => void;

export class EventBusMesh<TEvent> {
  private readonly observers = new Map<string, Set<EventObserver<TEvent>>>();

  constructor(private readonly eventType: (event: TEvent) => string) {}

  subscribe(type: string | "*", observer: EventObserver<TEvent>): () => void {
    const observers = this.observers.get(type) ?? new Set<EventObserver<TEvent>>();
    observers.add(observer);
    this.observers.set(type, observers);

    return () => {
      observers.delete(observer);
      if (observers.size === 0) {
        this.observers.delete(type);
      }
    };
  }

  publish(event: TEvent): void {
    const type = this.eventType(event);
    this.observers.get(type)?.forEach((observer) => observer(event));
    this.observers.get("*")?.forEach((observer) => observer(event));
  }

  publishMany(events: TEvent[]): void {
    events.forEach((event) => this.publish(event));
  }
}
