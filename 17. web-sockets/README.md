# WebSockets in Angular (v17+)

## Core Concept
WebSockets provide a full-duplex communication channel over a single, long-lived TCP connection. Unlike traditional HTTP, which is a stateless, request-response protocol, WebSockets allow for persistent, bidirectional communication between a client (browser) and a server. This makes them ideal for real-time applications where low-latency, continuous data exchange is critical.

### Why WebSockets?
-   **Real-time Updates**: Enables instant pushing of data from the server to the client without the client constantly polling.
-   **Low Latency**: Reduced overhead compared to repeated HTTP requests. After the initial handshake, message frames are small.
-   **Full-Duplex**: Both client and server can send data simultaneously.
-   **Persistent Connection**: A single connection remains open, reducing connection setup overhead.

### Comparison with HTTP:
| Feature           | HTTP (Request/Response)                      | WebSockets (Persistent Connection)                 |
| :---------------- | :------------------------------------------- | :------------------------------------------------- |
| **Communication** | Unidirectional (client requests, server responds) | Full-duplex (bidirectional)                        |
| **Connection**    | Stateless, connection closed after each response | Stateful, persistent, single TCP connection        |
| **Overhead**      | High overhead per request (headers)          | Low overhead per message (after handshake)         |
| **Latency**       | Higher (for continuous updates, requires polling) | Very Low (instant push)                            |
| **Use Cases**     | REST APIs, static content, form submissions  | Chat, live dashboards, gaming, real-time analytics |

### Handshake Process:
1.  The client initiates a standard HTTP request to a WebSocket server (`ws://` for insecure, `wss://` for secure).
2.  The client sends an `Upgrade` header, requesting to switch to the WebSocket protocol.
3.  If the server supports WebSockets, it responds with a special handshake response, acknowledging the upgrade.
4.  Once the handshake is complete, the connection is "upgraded" to a WebSocket, and full-duplex communication can begin.

---

### 1. Native WebSocket API

The browser provides a native `WebSocket` API, which is a low-level interface for establishing and managing WebSocket connections.

```typescript
// native-websocket.service.ts (Example of native API usage)
import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class NativeWebSocketService {
  private socket!: WebSocket;
  private messageSubject = new Subject<any>();
  public messages$: Observable<any> = this.messageSubject.asObservable();

  constructor() { }

  connect(url: string): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      console.warn('WebSocket already connected.');
      return;
    }

    this.socket = new WebSocket(url);

    this.socket.onopen = (event) => {
      console.log('WebSocket connection opened:', event);
    };

    this.socket.onmessage = (event) => {
      console.log('WebSocket message received:', event.data);
      try {
        const data = JSON.parse(event.data);
        this.messageSubject.next(data);
      } catch (e) {
        this.messageSubject.next(event.data); // Send raw data if not JSON
      }
    };

    this.socket.onclose = (event) => {
      console.log('WebSocket connection closed:', event);
      // Implement reconnect logic here
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.messageSubject.error(error);
    };
  }

  send(message: any): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected. Message not sent:', message);
    }
  }

  close(): void {
    if (this.socket) {
      this.socket.close();
    }
  }
}
```
*   **Usage**:
    ```typescript
    // In a component
    constructor(private wsService: NativeWebSocketService) {
      this.wsService.connect('ws://localhost:8080/ws');
      this.wsService.messages$.subscribe(msg => console.log('Component received:', msg));
    }
    sendMessage(): void {
      this.wsService.send({ type: 'chat', text: 'Hello!' });
    }
    ```

---

### 2. RxJS `WebSocketSubject`

For Angular applications, integrating WebSockets with RxJS provides a much more powerful, reactive, and convenient way to handle the stream of messages, connections, and reconnections. `WebSocketSubject` from `rxjs/webSocket` is the recommended tool.

*   **`webSocket(urlConfig: string | WebSocketSubjectConfig)`**: Creates a `WebSocketSubject` instance.

```typescript
// websocket.service.ts (RxJS WebSocketSubject example)
import { Injectable } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { retryWhen, delay, tap } from 'rxjs/operators';
import { Observable, timer } from 'rxjs';

interface WsMessage {
  type: string;
  payload: any;
}

@Injectable({ providedIn: 'root' })
export class WebSocketRxjsService {
  private socket$!: WebSocketSubject<any>;
  private WS_URL = 'ws://localhost:8080/ws'; // Replace with your WebSocket server URL

  public messages$: Observable<any>;

  constructor() {
    this.messages$ = this.connect();
  }

  private connect(): Observable<any> {
    // Create the WebSocketSubject
    this.socket$ = webSocket({
      url: this.WS_URL,
      // Optional: serializing/deserializing messages
      serializer: (msg) => JSON.stringify(msg),
      deserializer: (msg) => JSON.parse(msg.data),
      openObserver: {
        next: () => console.log('RxJS WebSocket: Connection opened!')
      },
      closeObserver: {
        next: () => console.log('RxJS WebSocket: Connection closed!')
      }
    });

    // Handle errors and implement retry/reconnection logic
    return this.socket$.pipe(
      retryWhen(errors => errors.pipe(
        tap(err => console.error('RxJS WebSocket: Error occurred:', err)),
        delay(2000), // Wait 2 seconds before retrying
        tap(() => console.log('RxJS WebSocket: Retrying connection...'))
      ))
    );
  }

  send(message: WsMessage): void {
    if (this.socket$) {
      this.socket$.next(message);
    } else {
      console.warn('RxJS WebSocket not connected. Message not sent:', message);
    }
  }

  close(): void {
    if (this.socket$) {
      this.socket$.complete(); // Closes the connection
    }
  }
}
```
*   **Usage**:
    ```typescript
    // In a component
    constructor(private wsService: WebSocketRxjsService) {
      this.wsService.messages$.subscribe({
        next: msg => console.log('Component received:', msg),
        error: err => console.error('Component error:', err),
        complete: () => console.log('Component stream completed')
      });
    }
    sendMessage(): void {
      this.wsService.send({ type: 'chat', payload: { text: 'Hello from RxJS!' } });
    }
    ```

---

### 3. Real-World Use Cases

*   **Chat Applications**: Instant messaging, group chats.
*   **Live Dashboards**: Stock tickers, real-time analytics, sports scores.
*   **Collaborative Editing**: Google Docs-like applications where multiple users edit content simultaneously.
*   **Notifications**: Pushing real-time alerts or notifications to users.
*   **Gaming**: Multi-player online games.
*   **Location Tracking**: Real-time GPS updates.

---

### 4. Connection Management & Robustness

Building a robust WebSocket connection requires more than just connecting.

*   **Automatic Reconnects**: Implement `retryWhen` or similar logic to automatically try to re-establish the connection after a disconnection (with exponential backoff).
*   **Heartbeat (Ping/Pong)**: Send small "ping" messages from the client and expect "pong" from the server. This helps:
    *   Keep the connection alive (preventing timeouts from proxies/firewalls).
    *   Detect unresponsive connections even if the TCP connection is technically open.
*   **Graceful Disconnection**: Handle user-initiated disconnections cleanly.
*   **Buffering Messages**: Queue messages to be sent if the connection is temporarily down, sending them once re-established.
*   **Error Handling**: Centralize error logging and user notification.

---

### 5. Serialization/Deserialization

WebSocket messages are typically strings. You need to convert JavaScript objects to strings before sending and back to objects upon receiving.

*   **JSON**: The most common format (`JSON.stringify()` / `JSON.parse()`). `WebSocketSubject` can handle this automatically with `serializer` and `deserializer` options.
*   **Binary Data**: For performance-critical applications, binary formats (e.g., ArrayBuffer, Protobuf, MessagePack) can be used, but require more complex handling.

---

## The "Industry" Way
-   **Encapsulate in a Service**: Always encapsulate WebSocket logic within a dedicated Angular service (`WebSocketService`, `ChatService`, etc.) to promote reusability and separation of concerns.
-   **Leverage RxJS `WebSocketSubject`**: Use `WebSocketSubject` for all WebSocket interactions due to its powerful integration with RxJS operators for handling streams, errors, and reconnections reactively.
-   **Implement Robust Reconnection Strategy**: Use `retryWhen` with delays and tap operators to log attempts, ensuring the application gracefully handles temporary network outages.
-   **Secure Connections (WSS)**: Always use `wss://` (WebSocket Secure) in production for encrypted communication, similar to HTTPS.
-   **Authentication and Authorization**: Implement proper authentication when establishing the WebSocket connection and authorize messages on the server side.
-   **Heartbeat Mechanism**: Integrate a ping/pong heartbeat to detect unresponsive connections and keep them alive.
-   **Serialization**: Stick to JSON for message serialization/deserialization unless there's a compelling performance reason for binary.
-   **Manage Subscriptions**: Ensure that subscriptions to WebSocket observables are properly managed (`async` pipe, `takeUntilDestroyed()`, `ngOnDestroy`) to prevent memory leaks.

---

## Common Pitfalls
-   **Not Handling Disconnections**: Failing to implement automatic reconnection logic leads to broken real-time functionality when network issues occur.
-   **No Heartbeat**: Connections can silently drop due to proxies/firewalls without client or server knowing, leading to unresponsive applications.
-   **Over-reconnecting**: Trying to reconnect too aggressively can overload the server or consume client resources. Implement exponential backoff.
-   **Sending Too Much Data**: Over-optimizing for real-time can lead to sending unnecessary amounts of data, consuming bandwidth and increasing processing load.
-   **Security Vulnerabilities**:
    *   **No WSS**: Using `ws://` in production exposes data to eavesdropping.
    *   **No Origin Check**: Servers must validate the `Origin` header to prevent cross-site WebSocket hijacking.
    *   **No Authentication/Authorization**: Allowing unauthenticated access or unauthorized actions can be a major security flaw.
-   **Memory Leaks**: Unmanaged RxJS subscriptions to WebSocket streams can lead to memory leaks.
-   **Ignoring Server-Side**: Building robust WebSockets requires robust server-side implementation for scaling, load balancing, and message routing.
-   **Message Ordering**: WebSockets guarantee message ordering *within a single connection*. If reconnections happen, or multiple connections, message order across the entire application may not be guaranteed without application-level sequencing.
