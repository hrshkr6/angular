# Machine Coding Challenges: WebSockets

## Level 1: Real-time Counter (Junior)
**Goal**: Display a real-time counter that updates from a WebSocket server.
- **Task**: Create an Angular component that connects to a simple WebSocket server (which you might need to mock or set up separately) and displays a number that the server continuously sends.
- **Requirement**:
  - Set up a simple mock WebSocket server (e.g., using `ws` library in Node.js) that sends a continually incrementing counter every second. (Alternatively, mock the `WebSocketSubject` if server setup is not possible within this environment).
  - Create a `CounterService` (standalone) that encapsulates the WebSocket connection using **`rxjs/webSocket`'s `webSocket` function**.
  - The `CounterService` should expose an `Observable<number>` for the counter value.
  - Create a `CounterComponent` (standalone) that injects `CounterService` and displays the latest counter value.
  - Ensure the component cleans up the WebSocket subscription when destroyed.
  - Verify that the counter updates in real-time in your Angular application.

## Level 2: Robust Stock Ticker (Mid)
**Goal**: Build a stock ticker that receives real-time price updates and handles network disconnections gracefully.
- **Task**: Create a component that displays stock prices from a WebSocket server, with automatic reconnection.
- **Requirement**:
  - Assume a WebSocket server sends messages like `{ symbol: 'GOOG', price: 1500.25 }` every ~500ms for various symbols.
  - Create a `StockService` (standalone) that uses `rxjs/webSocket` to connect to this server.
  - Implement a **reconnection strategy** using `retryWhen`, `delay`, and `take(maxAttempts)` (or an infinite retry with a message) so that if the WebSocket connection drops, it automatically attempts to reconnect after a short delay (e.g., 2-5 seconds).
  - The `StockService` should expose an `Observable<StockPrice[]>` that contains the latest prices for all tracked stocks.
  - Create a `StockTickerComponent` (standalone) that displays the real-time stock prices.
  - Display connection status (e.g., "Connected", "Disconnected, retrying...", "Connection Error").
  - Test by temporarily stopping and restarting your mock WebSocket server (or disconnecting your network) to verify the reconnection logic.

## Level 3: Simple Chat Application (Senior/Architect)
**Goal**: Build a basic real-time chat application using WebSockets, including sending, receiving, and displaying messages.
- **Task**: Implement a `ChatComponent` where users can type messages and see messages from others in real-time.
- **Requirement**:
  - Assume a WebSocket server that broadcasts messages sent by one client to all connected clients. Messages should have a `user` and `text` property.
  - Create a `ChatService` (standalone) that uses `rxjs/webSocket` to manage the WebSocket connection.
  - The `ChatService` should expose an `Observable<ChatMessage[]>` (where `ChatMessage` is `{ user: string; text: string; timestamp: Date; }`) for all incoming chat messages.
  - The `ChatService` should also have a `sendMessage(text: string)` method.
  - Create a `ChatComponent` (standalone) that:
    *   Displays all received chat messages in a scrollable area.
    *   Has an input field and a "Send" button to allow the user to send messages (assume a default username for now).
    *   Ensure new messages automatically scroll into view.
    *   Include basic error handling and display a "Disconnected" message if the WebSocket drops.
  - (Optional): Implement a simple "user joined/left" message using `WebSocketSubject`'s `openObserver` and `closeObserver` if your server supports it.
  - (Optional): Use the `takeUntilDestroyed()` operator for managing subscriptions.
