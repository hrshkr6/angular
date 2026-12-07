# Interview Questions: WebSockets

### 1. The Basics: What are WebSockets, and how do they differ from traditional HTTP in terms of communication? When would you choose WebSockets over HTTP?
**Star Answer**:
-   **WebSockets**: A communication protocol that provides full-duplex (bidirectional), persistent, and low-latency communication over a single TCP connection between a client and a server. After an initial HTTP handshake, the connection is "upgraded" to a WebSocket connection, which remains open.
-   **Difference from HTTP**:
    *   **Communication Model**: HTTP is a request-response protocol; the client sends a request, and the server sends a response, then the connection is typically closed. WebSockets are full-duplex; both client and server can send data at any time without a prior request.
    *   **Connection State**: HTTP is largely stateless; each request is independent. WebSockets are stateful; they maintain a persistent, open connection.
    *   **Overhead**: HTTP has higher overhead per message due to headers in each request/response. WebSockets have a high initial handshake cost but very low overhead per message frame thereafter.
-   **When to Choose WebSockets**: WebSockets are ideal for **real-time applications** where instant, continuous data updates are crucial, and low latency is required. Examples include:
    *   Chat applications.
    *   Live dashboards (stock tickers, sports scores).
    *   Multiplayer online games.
    *   Real-time notifications.
    *   Collaborative editing tools.
    *   Any scenario requiring constant, bidirectional data flow between client and server.

### 2. The Comparison: How does `rxjs/webSocket`'s `WebSocketSubject` enhance WebSocket communication in an Angular application compared to the native `WebSocket` API?
**Star Answer**: `WebSocketSubject` from `rxjs/webSocket` is a wrapper around the native `WebSocket` API that seamlessly integrates WebSockets into the RxJS reactive programming paradigm, offering significant advantages:
-   **Reactive Stream**: It turns the WebSocket connection into an `Observable` for incoming messages and an `Observer` for outgoing messages. This allows you to treat WebSocket data as a stream that can be piped through powerful RxJS operators.
-   **Error Handling & Retry**: Simplifies robust error handling and automatic reconnection logic using RxJS operators like `catchError` and `retryWhen`, which are difficult to manage manually with the native API.
-   **Serialization/Deserialization**: Provides `serializer` and `deserializer` options in its configuration, automatically handling `JSON.stringify` for outgoing messages and `JSON.parse` for incoming messages.
-   **Connection Management**: Offers configuration options for `openObserver` and `closeObserver` to react to connection state changes, and can be configured for automatic reconnections.
-   **Unicast/Multicast Behavior**: Acts as a Subject, allowing multiple components to subscribe to the same underlying WebSocket connection, effectively multicasting incoming messages.

In essence, `WebSocketSubject` transforms the imperative, event-driven native WebSocket API into a declarative, stream-based approach, which is a perfect fit for Angular's reactive ecosystem.

### 3. The Scenario: "You're building a live dashboard in Angular that streams data via WebSockets. The connection is occasionally unstable. How would you implement a robust reconnection strategy for your WebSocket service?"
**Star Answer**: I would use `rxjs/webSocket`'s `WebSocketSubject` and combine it with RxJS operators to implement a robust reconnection strategy.

**Steps**:
1.  **Encapsulate in Service**: Create a dedicated `WebSocketService` that manages the `WebSocketSubject`.
2.  **`retryWhen` Operator**: Pipe the `WebSocketSubject`'s output through `retryWhen`. This operator intercepts errors (disconnections) and allows us to define custom retry logic.
3.  **Delay with Exponential Backoff**: Inside `retryWhen`, use `delay` (or a more sophisticated exponential backoff strategy) to wait a certain period before attempting to reconnect. This prevents overwhelming the server with rapid reconnection attempts.
4.  **Max Retries (Optional)**: If desired, use `take(maxAttempts)` within `retryWhen` to limit the number of reconnection attempts before giving up and propagating the error.
5.  **Reconnection Notifications**: Use `tap` operators within `retryWhen` to log errors and reconnection attempts for debugging and to update the UI with connection status.

```typescript
import { Injectable } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { retryWhen, delay, tap, switchMap } from 'rxjs/operators';
import { Observable, timer, Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DataStreamService {
  private socket$: WebSocketSubject<any>;
  private reconnection$ = new Subject<void>();
  private WS_URL = 'wss://your-data-stream-api.com/ws';
  private MAX_RETRIES = 5;
  private RETRY_INTERVAL_MS = 3000;

  public messages$: Observable<any>;
  public connectionStatus$ = new BehaviorSubject<boolean>(false);

  constructor() {
    this.messages$ = this.reconnection$.pipe(
      switchMap(() => this.connect()) // Reconnect when reconnection$ emits
    );
    this.reconnection$.next(); // Initial connection
  }

  private connect(): Observable<any> {
    this.connectionStatus$.next(false); // Set status to disconnected

    const ws = webSocket({
      url: this.WS_URL,
      serializer: (msg) => JSON.stringify(msg),
      deserializer: (msg) => JSON.parse(msg.data),
      openObserver: { next: () => { console.log('WS Connected'); this.connectionStatus$.next(true); } },
      closeObserver: { next: () => { console.log('WS Disconnected'); this.connectionStatus$.next(false); } }
    });

    return ws.pipe(
      retryWhen(errors => errors.pipe(
        tap(err => console.error('WS Error, attempting reconnect:', err)),
        delay(this.RETRY_INTERVAL_MS),
        // take(this.MAX_RETRIES) // Uncomment to limit retries
      ))
    );
  }

  sendMessage(message: any): void {
    if (this.socket$ && this.connectionStatus$.getValue()) {
      this.socket$.next(message);
    } else {
      console.warn('WebSocket not connected, message queued or dropped:', message);
      // Here, you could queue messages to send upon reconnection
    }
  }

  // Manually trigger reconnect (e.g., from UI)
  reconnect(): void {
    this.reconnection$.next();
  }
}
```
This strategy ensures that the application attempts to recover from transient network issues automatically, providing a more robust user experience.

### 4. The Senior/Architect: Discuss the security considerations when implementing WebSockets, particularly regarding origin checks, authentication, and data integrity.
**Star Answer**: While WebSockets offer great benefits, they introduce security concerns that must be addressed:
-   **Origin Checks**: This is paramount. WebSocket servers **must** validate the `Origin` header in the HTTP handshake request. If the origin is not an allowed domain, the server should reject the connection. This prevents Cross-Site WebSocket Hijacking (CSWSH) attacks, where a malicious site tries to connect to your WebSocket server.
-   **Authentication**:
    *   **Handshake Phase**: Authentication typically occurs during the initial HTTP handshake. This can be via standard HTTP headers (e.g., `Authorization: Bearer <token>`) or cookies.
    *   **Token-Based**: After a successful HTTP authentication, the server might issue a short-lived token to the client, which is then sent with the WebSocket handshake or as the first message over the WebSocket.
    *   **Avoid Query Parameters**: Passing authentication tokens in query parameters (`ws://.../ws?token=...`) is generally discouraged as they can be logged by proxies or browsers.
-   **Authorization**: After authentication, the server must authorize each incoming WebSocket message. Not all authenticated users should be allowed to perform all actions or subscribe to all data streams. This involves checking user roles/permissions for each message.
-   **Data Integrity & Confidentiality (WSS)**:
    *   **Always use `wss://`**: Just like HTTPS, `wss://` encrypts WebSocket traffic (using TLS/SSL). This is non-negotiable for production to protect data from eavesdropping and tampering.
    *   **Input Validation**: Both client and server must rigorously validate all incoming data. Do not trust any data received from the client.
-   **DDoS Attacks**: WebSocket servers are stateful and can consume more resources per connection. They can be targets for DDoS attacks. Implement rate limiting and connection limits.
-   **Cross-Site Scripting (XSS)**: If your application displays unsanitized WebSocket messages, it can be vulnerable to XSS. Always sanitize user-generated content.

Failing to implement these security measures can expose your application and users to significant risks.

### 5. The Senior/Architect: How would you implement a "heartbeat" or "ping-pong" mechanism for a WebSocket connection, and why is it important for reliability?
**Star Answer**: A heartbeat or ping-pong mechanism involves periodically sending small control messages (pings) from one side of the connection (client or server) and expecting a response (pong) from the other.

**Implementation**:
-   **Server-Side**: The server typically sends ping frames at regular intervals (e.g., every 30-60 seconds). If it doesn't receive a pong frame within a certain timeout, it assumes the connection is dead and closes it.
-   **Client-Side (Angular)**:
    1.  **`setInterval`**: Use `setInterval` to periodically send a custom "ping" message (or `WebSocketSubject`'s native ping/pong if implemented by the server).
    2.  **`timeout` Operator**: On the incoming message stream, use the RxJS `timeout` operator to detect if no message (including pong) has been received within a defined interval. If it times out, it will error, triggering the `retryWhen` logic for reconnection.
    3.  **`openObserver`**: Start the ping interval when the WebSocket connection opens (`openObserver`).
    4.  **`closeObserver`/`ngOnDestroy`**: Clear the `setInterval` when the connection closes or the component is destroyed.

**Why it's Important for Reliability**:
1.  **Detecting Dead Connections**: Standard TCP connections can stay "open" even if the underlying network path is broken (e.g., client laptop goes to sleep, firewall drops packets). A heartbeat quickly detects these "half-open" connections that would otherwise appear alive but are not transmitting data.
2.  **Preventing Timeouts**: Many network intermediaries (proxies, load balancers, firewalls) have idle timeout limits. Sending periodic pings keeps the connection active and prevents these intermediaries from unilaterally closing it.
3.  **Graceful Recovery**: By actively monitoring the connection's liveness, the application can trigger reconnection logic (e.g., using `retryWhen`) much faster than waiting for a network error that might never arrive, leading to a more responsive and reliable user experience.

Without a heartbeat, a client might believe it's connected, but no messages are flowing, leading to a frozen UI and a poor user experience.
