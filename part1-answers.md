# Part 1: Node Internals

## Question 1: What is the Node.js Event Loop?

The event loop is the mechanism that lets Node.js run non-blocking code on a single JavaScript thread. When an async task (a timer, file read or network request) finishes, its callback waits in a queue. The event loop keeps checking: whenever the call stack is empty, it takes the next waiting callback and pushes it onto the stack to run.

It goes through phases in a fixed order, again and again:

1. **Timers**: callbacks from `setTimeout` / `setInterval` whose time has passed.
2. **Pending callbacks**: some system-level I/O callbacks that were deferred (for example, some TCP errors).
3. **Idle / prepare**: used internally.
4. **Poll**: gets new I/O events and runs their callbacks. It waits here when nothing else is scheduled.
5. **Check**: callbacks from `setImmediate`.
6. **Close callbacks**: for example `socket.on("close")`.

Between callbacks, Node empties the **microtask queues**: first `process.nextTick`, then Promise callbacks (`.then`, `await`). The process exits when no work is left (no pending timers, I/O or handles).

## Question 2: What is Libuv and What Role Does It Play in Node.js?

Libuv is a C library that gives Node.js its asynchronous, non-blocking I/O. V8 only runs JavaScript; libuv does the rest:

- It **implements the event loop** and its phases.
- It uses the operating system's fast async APIs for network I/O (epoll on Linux, kqueue on macOS, IOCP on Windows), so a single thread can watch thousands of sockets.
- It provides the **thread pool** for work that the OS can't do asynchronously: file system operations, DNS `lookup`, some `crypto` (pbkdf2, scrypt, randomBytes) and `zlib`.
- It handles timers, child processes, signals and pipes, and works the same way on every operating system.

## Question 3: How Does Node.js Handle Asynchronous Operations Under the Hood?

1. Your JS calls an async API, for example `fs.readFile(path, cb)`.
2. Node's C++ bindings pass the request to **libuv** and register the callback. The JS function returns right away, so the main thread keeps running other code.
3. Libuv does the work:
   - **network I/O** → registered with the OS (epoll/kqueue/IOCP), with no extra thread;
   - **file system / DNS lookup / crypto / zlib** → sent to the **thread pool**.
4. When the work finishes, libuv puts the completion (and its callback) in the right event loop queue.
5. When the call stack is empty, the **event loop** picks up the callback and V8 runs it on the main thread. Promises work the same way: their resolution callbacks go in the microtask queue, which runs before the next macrotask.

So JavaScript runs on one thread, but the waiting happens in the OS and the libuv thread pool.

## Question 4: What is the Difference Between the Call Stack, Event Queue, and Event Loop in Node.js?

| | What it is | Role |
|---|---|---|
| **Call Stack** | A LIFO stack of the functions running right now (in V8) | Runs synchronous code one frame at a time. Only one thing runs at a time. |
| **Event Queue** (callback / task queue) | FIFO queues of callbacks that are ready to run (timers, I/O, `setImmediate`, close), plus the microtask queues (`nextTick`, Promises) | Holds finished async work until the stack is free. |
| **Event Loop** | The loop (from libuv) that connects the two | When the call stack is empty, it moves the next callback from the queues to the stack, going phase by phase. |

Example: `setTimeout(cb, 0)` → the timer is handed to libuv; `cb` goes into the timers queue when it expires; the event loop pushes `cb` onto the call stack only once the current synchronous code has finished.

## Question 5: What is the Node.js Thread Pool and How to Set the Thread Pool Size?

The thread pool is a group of worker threads managed by **libuv**. It runs operations that would otherwise block the main thread and that have no async OS API: most `fs` operations, `dns.lookup`, CPU-heavy `crypto` (`pbkdf2`, `scrypt`, `randomBytes`, …) and `zlib` compression. Network sockets do **not** use it.

- The default size is **4** threads (the maximum is 1024).
- Set it with the environment variable **`UV_THREADPOOL_SIZE`**, before the pool is first used (best: before Node starts):

```bash
UV_THREADPOOL_SIZE=8 node index.js
```

or at the very top of the entry file, before anything uses the pool:

```js
process.env.UV_THREADPOOL_SIZE = 8;
```

Example: with the default size, running 6 `crypto.pbkdf2` calls at once finishes 4 together, and the other 2 wait for a free thread.

## Question 6: How Does Node.js Handle Blocking and Non-Blocking Code Execution?

- **Blocking code** runs synchronously on the main thread. Nothing else can run until it finishes: no other requests, no timers, no callbacks. Examples: `fs.readFileSync`, long `for` loops, `JSON.parse` of a huge string, heavy calculations.
- **Non-blocking code** starts an operation and returns right away. Libuv does the work (with the OS or the thread pool), and the callback / Promise result is handled later by the event loop. Examples: `fs.readFile`, `fs.promises.readFile`, `http` requests, database queries.

```js
// Blocking
const data = fs.readFileSync("file.txt", "utf-8");
console.log(data);
console.log("after"); // waits for the read

// Non-blocking
fs.readFile("file.txt", "utf-8", (err, data) => console.log(data));
console.log("after"); // prints first
```

Because a server shares one JS thread between all users, blocking code slows down **every** request. Best practice: use the async APIs, keep sync APIs for startup scripts, and move CPU-heavy work to `worker_threads` or child processes.
