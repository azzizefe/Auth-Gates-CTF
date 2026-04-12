# Rate Limit Playground 🚀

An educational playground to simulate and visualize various rate-limiting algorithms. This tool is part of the **Auth-Gates CTF** project.

## Features

- **Multi-Algorithm Support**:
  - **Token Bucket**: Classic algorithm allowing bursts.
  - **Leaky Bucket**: Smooths traffic to a constant rate using a queue.
  - **Fixed Window**: Simple counter-based limiting per time window.
  - **Sliding Window**: Precise timestamp-based limiting to prevent boundary spikes.
- **Real-time Visualization**: Live charts and state visualizers for each algorithm.
- **Standalone Mode**: Works without any backend. Data is saved to `LocalStorage` if Firebase is unavailable.
- **Educational Insights**: Detailed explanations and diagrams for each algorithm.
- **Stress Testing**: Simulate high-frequency traffic to see algorithms in action.

## Getting Started

### Prerequisites

- Node.js (v18+)
- npm

### Installation

```bash
cd playground
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

## How it Works

The playground simulates a "Protection Layer" that intercepts incoming requests. You can configure:
- **Algorithm**: The strategy used to limit requests.
- **Capacity**: Maximum requests or tokens allowed.
- **Refill/Leak Rate**: How fast the bucket refills or the queue leaks.
- **Window Size**: The duration for window-based algorithms.

All results are saved as reports for later review.
