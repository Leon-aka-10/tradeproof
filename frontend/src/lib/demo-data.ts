export const demo = {
  count: 248,
  countDelta: "+12.5%",
  volume: 2450000,
  volumeDelta: "+18.7%",
  evidencePct: 74,
  lastActivity: "2m ago",
  sparkCount: [4, 6, 5, 8, 7, 10, 9, 12],
  sparkVolume: [3, 5, 4, 7, 6, 9, 8, 11],
  sparkEvidence: [6, 6, 7, 7, 8, 8, 9, 9],
  sparkActivity: [2, 5, 3, 6, 4, 7, 5, 8],
  weekLabels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  weekValues: [30000, 95000, 60000, 80000, 120000, 100000, 128500],
  recent: [
    { kind: "received", label: "Received", when: "Dec 21, 2026 - 14:32", amount: 250000 },
    { kind: "sent", label: "Sent", when: "Dec 21, 2026 - 11:20", amount: -120000 },
    { kind: "swap", label: "Swap", when: "Dec 20, 2026 - 18:45", amount: 75000 },
  ],
} as const;