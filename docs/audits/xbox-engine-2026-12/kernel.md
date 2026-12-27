# Xbox kernel exports

Part of the [Xbox engine audit](README.md). One row per kernel export ordinal. The game calls them through the import
table; `engine/xboxrecomp/src/kernel/kernel_bridge.c` routes 347 ordinals to `bridge_*` functions and 24 to data slots at
`XBOX_KERNEL_DATA_BASE` (371 in all). `kernel_thunks.c:xbox_resolve_ordinal` is a second, 193-case resolver that also
runs while a mapped XBE is set up; its no-XBE reference list has 147 entries. Both must agree.

- **Our body (HP1):** lines of code in the bridge and `xbox_*` bodies; `stub/log only` = reads arguments, logs, returns a
  constant; `no-op / fixed value` and `partial` were relabelled from a 15+15 row sample (2026-12-21). All labels
are preliminary: the sample found 6 of 30 wrong. Some data exports go through wrapper functions (for example 120, 154).
- **Named in a unit test:** ports whose test files contain the name literally (49 exports in any port, 48 in HP1 and
  HP2). Tests that work by ordinal (for example the directory test for 207) or the bridge-map checks are not seen by
  this; a name hit can also be a comment (65).
- **Body differs from HP1 in:** ports where the function text is not identical (HP3 54, HP4 56, NFSU 5, NFSU2 4,
  FlatOut 4, HP2 0).
- **Imported by:** HP1 imports 110 exports, HP2 115. Both import 139 and 142, which are no-ops or fixed values. 79 of
  HP1's and 85 of HP2's imports have no literal test match.

## Edge cases and sources per area

| Area | Edge cases to test | Sources |
|---|---|---|
| Ke / Kf (waits, events, timers, DPCs, IRQL) | timeout 0, infinite, relative vs absolute; a signal before the wait; pulse with no waiter; a DPC queued twice; IRQL raise/lower order; alertable waits | XboxDevWiki, NT DDK docs, xemu, Cxbx-Reloaded |
| Nt (files, events, memory) | bad or closed handles, NULL out-pointers, paths with `\??\`, `D:`, `T:`, `U:`, missing files, short reads at end of file, overlapped I/O, directory enumeration end, allocation at fixed addresses, protection flags | XboxDevWiki, NT native API docs, xemu |
| Rtl (strings, memory, critical sections) | empty strings, Length vs MaximumLength, odd byte counts in Unicode, buffers too small, overlapping copies, recursive critical sections | Microsoft RTL docs, ReactOS behaviour notes |
| Mm (memory) | contiguous allocations at alignment limits, size 0, freeing twice, queries of unmapped addresses | XboxDevWiki, xemu |
| Ob / Ps (objects, threads) | reference counts, closing an object in use, thread start/exit codes, stack size limits | NT docs, Cxbx-Reloaded |
| Io / Fsc / Hal / Av | device requests the games never send (prove it), shutdown notification order, AV mode values | XboxDevWiki |
| Xc / Xe / data exports | values the console really holds (keys are zero here; say so), structure layouts | XboxDevWiki |

| Ord | Area | Export | Our body (HP1) | Named in a unit test | Body differs from HP1 in | Missing in | Imported by | Checked vs docs | Status |
|--:|---|---|---|---|---|---|---|---|---|
| 1 | Av (video) | `AvGetSavedDataAddress` | 2 lines | HP1, HP2 | — | — | HP1, HP2 | no | todo |
| 2 | Av (video) | `AvSendTVEncoderOption` | 41 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 3 | Av (video) | `AvSetDisplayMode` | 30 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 4 | Av (video) | `AvSetSavedDataAddress` | 3 lines | none | — | — | HP1, HP2 | no | todo |
| 5 | Debug | `DbgBreakPoint` | 5 lines | none | — | — | — | no | todo |
| 6 | Debug | `DbgBreakPointWithStatus` | 3 lines | none | — | — | — | no | todo |
| 7 | Debug | `DbgLoadImageSymbols` | stub/log only | none | — | — | — | no | todo |
| 8 | Debug | `DbgPrint` | 10 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 9 | Hal | `HalReadSMCTrayState` | 8 lines | none | — | — | — | no | todo |
| 10 | Debug | `DbgPrompt` | stub/log only | none | — | — | — | no | todo |
| 11 | Debug | `DbgUnLoadImageSymbols` | stub/log only | none | — | — | — | no | todo |
| 12 | Ex (executive) | `ExAcquireReadWriteLockExclusive` | stub/log only | none | — | — | — | no | todo |
| 13 | Ex (executive) | `ExAcquireReadWriteLockShared` | stub/log only | none | — | — | — | no | todo |
| 14 | Ex (executive) | `ExAllocatePool` | 11 lines | none | — | — | HP2 | no | todo |
| 15 | Ex (executive) | `ExAllocatePoolWithTag` | 19 lines | none | — | — | HP1, HP2 | no | todo |
| 16 | Ex (executive) | `ExEventObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 17 | Ex (executive) | `ExFreePool` | 6 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 18 | Ex (executive) | `ExInitializeReadWriteLock` | partial (from the sample) | none | — | — | — | no | todo |
| 19 | Ex (executive) | `ExInterlockedAddLargeInteger` | 28 lines | none | — | — | — | no | todo |
| 20 | Ex (executive) | `ExInterlockedAddLargeStatistic` | 22 lines | none | — | — | — | no | todo |
| 21 | Ex (executive) | `ExInterlockedCompareExchange64` | 12 lines | none | — | — | — | no | todo |
| 22 | Ex (executive) | `ExMutantObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 23 | Ex (executive) | `ExQueryPoolBlockSize` | 10 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | HP3, HP4 | — | HP1, HP2 | no | todo |
| 24 | Ex (executive) | `ExQueryNonVolatileSetting` | 81 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | HP3, HP4, NFSU, NFSU2, FO | — | HP1, HP2 | no | todo |
| 25 | Ex (executive) | `ExReadWriteRefurbInfo` | stub/log only | none | — | — | — | no | todo |
| 26 | Ex (executive) | `ExRaiseException` | stub/log only | none | — | — | — | no | todo |
| 27 | Ex (executive) | `ExRaiseStatus` | stub/log only | none | — | — | — | no | todo |
| 28 | Ex (executive) | `ExReleaseReadWriteLock` | stub/log only | none | — | — | — | no | todo |
| 29 | Ex (executive) | `ExSaveNonVolatileSetting` | 10 lines | none | — | — | — | no | todo |
| 30 | Ex (executive) | `ExSemaphoreObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 31 | Ex (executive) | `ExTimerObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 32 | Ex (executive) | `ExfInterlockedInsertHeadList` | 12 lines | none | — | — | — | no | todo |
| 33 | Ex (executive) | `ExfInterlockedInsertTailList` | 12 lines | none | — | — | — | no | todo |
| 34 | Ex (executive) | `ExfInterlockedRemoveHeadList` | 24 lines | none | — | — | — | no | todo |
| 35 | Fsc (file cache) | `FscGetCacheSize` | 1 lines | none | — | — | — | no | todo |
| 36 | Fsc (file cache) | `FscInvalidateIdleBlocks` | stub/log only | none | — | — | — | no | todo |
| 37 | Fsc (file cache) | `FscSetCacheSize` | 3 lines | none | — | — | HP2 | no | todo |
| 38 | Hal | `HalClearSoftwareInterrupt` | 3 lines | none | — | — | — | no | todo |
| 39 | Hal | `HalDisableSystemInterrupt` | no-op / fixed value (from the sample) | none | — | — | — | no | todo |
| 40 | Hal | `HalDiskCachePartitionCount` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 41 | Hal | `HalDiskModelNumber` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 42 | Hal | `HalDiskSerialNumber` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 43 | Hal | `HalEnableSystemInterrupt` | stub/log only | none | — | — | — | no | todo |
| 44 | Hal | `HalGetInterruptVector` | 9 lines | none | — | — | HP1, HP2 | no | todo |
| 45 | Hal | `HalReadSMBusValue` | 49 lines | none | — | — | — | no | todo |
| 46 | Hal | `HalReadWritePCISpace` | 15 lines | none | — | — | HP1, HP2 | no | todo |
| 47 | Hal | `HalRegisterShutdownNotification` | 4 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 48 | Hal | `HalRequestSoftwareInterrupt` | 3 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 49 | Hal | `HalReturnToFirmware` | 72 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | HP3, HP4, NFSU | — | HP1, HP2 | no | todo |
| 50 | Hal | `HalWriteSMBusValue` | 8 lines | none | — | — | — | no | todo |
| 51 | Interlocked | `InterlockedCompareExchange` | 6 lines | HP1, HP2, NFSU, NFSU2, FO | — | — | — | no | todo |
| 52 | Interlocked | `InterlockedDecrement` | 6 lines | none | — | — | — | no | todo |
| 53 | Interlocked | `InterlockedIncrement` | 6 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 54 | Interlocked | `InterlockedExchange` | 6 lines | HP1, HP2, NFSU, NFSU2, FO | — | — | — | no | todo |
| 55 | Interlocked | `InterlockedExchangeAdd` | 6 lines | none | — | — | — | no | todo |
| 56 | Interlocked | `InterlockedFlushSList` | stub/log only | none | — | — | — | no | todo |
| 57 | Interlocked | `InterlockedPopEntrySList` | stub/log only | none | — | — | — | no | todo |
| 58 | Interlocked | `InterlockedPushEntrySList` | stub/log only | none | — | — | — | no | todo |
| 59 | Io | `IoAllocateIrp` | 11 lines | none | — | — | — | no | todo |
| 60 | Io | `IoBuildAsynchronousFsdRequest` | stub/log only | none | — | — | — | no | todo |
| 61 | Io | `IoBuildDeviceIoControlRequest` | 19 lines | none | — | — | — | no | todo |
| 62 | Io | `IoBuildSynchronousFsdRequest` | 18 lines | none | — | — | — | no | todo |
| 63 | Io | `IoCheckShareAccess` | stub/log only | none | — | — | — | no | todo |
| 64 | Io | `IoCompletionObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 65 | Io | `IoCreateDevice` | 48 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP2 | no | todo |
| 66 | Io | `IoCreateFile` | 14 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 67 | Io | `IoCreateSymbolicLink` | 47 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 68 | Io | `IoDeleteDevice` | 7 lines | none | — | — | — | no | todo |
| 69 | Io | `IoDeleteSymbolicLink` | 26 lines | none | — | — | HP1 | no | todo |
| 70 | Io | `IoDeviceObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 71 | Io | `IoFileObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 72 | Io | `IoFreeIrp` | 2 lines | none | — | — | — | no | todo |
| 73 | Io | `IoInitializeIrp` | 6 lines | none | — | — | — | no | todo |
| 74 | Io | `IoInvalidDeviceRequest` | 5 lines | none | — | — | HP2 | no | todo |
| 75 | Io | `IoQueryFileInformation` | 6 lines | none | — | — | — | no | todo |
| 76 | Io | `IoQueryVolumeInformation` | 6 lines | none | — | — | — | no | todo |
| 77 | Io | `IoQueueThreadIrp` | stub/log only | none | — | — | — | no | todo |
| 78 | Io | `IoRemoveShareAccess` | stub/log only | none | — | — | — | no | todo |
| 79 | Io | `IoSetIoCompletion` | 13 lines | none | — | — | — | no | todo |
| 80 | Io | `IoSetShareAccess` | stub/log only | none | — | — | — | no | todo |
| 81 | Io | `IoStartNextPacket` | 5 lines | none | — | — | HP2 | no | todo |
| 82 | Io | `IoStartNextPacketByKey` | 6 lines | none | — | — | — | no | todo |
| 83 | Io | `IoStartPacket` | 8 lines | none | — | — | HP2 | no | todo |
| 84 | Io | `IoSynchronousDeviceIoControlRequest` | 17 lines | none | — | — | — | no | todo |
| 85 | Io | `IoSynchronousFsdRequest` | 13 lines | none | — | — | — | no | todo |
| 86 | Io | `IofCallDriver` | 7 lines | none | — | — | — | no | todo |
| 87 | Io | `IofCompleteRequest` | 4 lines | none | — | — | HP2 | no | todo |
| 88 | Debug | `KdDebuggerEnabled` | no-op / fixed value (from the sample) | none | — | — | — | no | todo |
| 89 | Debug | `KdDebuggerNotPresent` | 1 lines | none | — | — | — | no | todo |
| 90 | Io | `IoDismountVolume` | stub/log only | none | — | — | — | no | todo |
| 91 | Io | `IoDismountVolumeByName` | stub/log only | none | — | — | — | no | todo |
| 92 | Ke (kernel) | `KeAlertResumeThread` | stub/log only | none | — | — | — | no | todo |
| 93 | Ke (kernel) | `KeAlertThread` | 10 lines | none | — | — | — | no | todo |
| 94 | Ke (kernel) | `KeBoostPriorityThread` | stub/log only | none | — | — | — | no | todo |
| 95 | Ke (kernel) | `KeBugCheck` | 10 lines | none | — | — | HP1, HP2 | no | todo |
| 96 | Ke (kernel) | `KeBugCheckEx` | 13 lines | none | — | — | — | no | todo |
| 97 | Ke (kernel) | `KeCancelTimer` | 15 lines | none | — | — | HP1, HP2 | no | todo |
| 98 | Ke (kernel) | `KeConnectInterrupt` | 20 lines | none | — | — | HP1, HP2 | no | todo |
| 99 | Ke (kernel) | `KeDelayExecutionThread` | 38 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 100 | Ke (kernel) | `KeDisconnectInterrupt` | 11 lines | none | — | — | HP1, HP2 | no | todo |
| 101 | Ke (kernel) | `KeEnterCriticalRegion` | stub/log only | none | — | — | — | no | todo |
| 102 | Mm (memory) | `MmGlobalData` | no-op / fixed value (from the sample) | none | — | — | — | no | todo |
| 103 | Ke (kernel) | `KeGetCurrentIrql` | 1 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | HP3, HP4 | — | — | no | todo |
| 104 | Ke (kernel) | `KeGetCurrentThread` | 1 lines | none | HP3, HP4 | — | — | no | todo |
| 105 | Ke (kernel) | `KeInitializeApc` | 13 lines | none | — | — | — | no | todo |
| 106 | Ke (kernel) | `KeInitializeDeviceQueue` | 11 lines | none | — | — | — | no | todo |
| 107 | Ke (kernel) | `KeInitializeDpc` | 20 lines | none | — | — | HP1, HP2 | no | todo |
| 108 | Ke (kernel) | `KeInitializeEvent` | 20 lines | none | — | — | — | no | todo |
| 109 | Ke (kernel) | `KeInitializeInterrupt` | 25 lines | none | — | — | HP1, HP2 | no | todo |
| 110 | Ke (kernel) | `KeInitializeMutant` | 18 lines | none | HP3, HP4 | — | — | no | todo |
| 111 | Ke (kernel) | `KeInitializeQueue` | 16 lines | none | — | — | — | no | todo |
| 112 | Ke (kernel) | `KeInitializeSemaphore` | 19 lines | none | HP3, HP4 | — | — | no | todo |
| 113 | Ke (kernel) | `KeInitializeTimerEx` | 35 lines | none | — | — | HP1, HP2 | no | todo |
| 114 | Ke (kernel) | `KeInsertByKeyDeviceQueue` | stub/log only | none | — | — | — | no | todo |
| 115 | Ke (kernel) | `KeInsertDeviceQueue` | stub/log only | none | — | — | — | no | todo |
| 116 | Ke (kernel) | `KeInsertHeadQueue` | stub/log only | none | — | — | — | no | todo |
| 117 | Ke (kernel) | `KeInsertQueue` | stub/log only | none | — | — | — | no | todo |
| 118 | Ke (kernel) | `KeInsertQueueApc` | stub/log only | none | — | — | — | no | todo |
| 119 | Ke (kernel) | `KeInsertQueueDpc` | 40 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 120 | Ke (kernel) | `KeInterruptTime` | 4 lines | none | — | — | — | no | todo |
| 121 | Ke (kernel) | `KeIsExecutingDpc` | stub/log only | none | — | — | — | no | todo |
| 122 | Ke (kernel) | `KeLeaveCriticalRegion` | stub/log only | none | — | — | — | no | todo |
| 123 | Ke (kernel) | `KePulseEvent` | 15 lines | none | HP3, HP4 | — | — | no | todo |
| 124 | Ke (kernel) | `KeQueryBasePriorityThread` | 7 lines | none | HP3, HP4 | — | — | no | todo |
| 125 | Ke (kernel) | `KeQueryInterruptTime` | 4 lines | none | — | — | HP2 | no | todo |
| 126 | Ke (kernel) | `KeQueryPerformanceCounter` | 6 lines | none | — | — | — | no | todo |
| 127 | Ke (kernel) | `KeQueryPerformanceFrequency` | 6 lines | none | — | — | — | no | todo |
| 128 | Ke (kernel) | `KeQuerySystemTime` | 13 lines | none | — | — | HP1, HP2 | no | todo |
| 129 | Ke (kernel) | `KeRaiseIrqlToDpcLevel` | 6 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 130 | Ke (kernel) | `KeRaiseIrqlToSynchLevel` | 1 lines | none | HP3, HP4 | — | — | no | todo |
| 131 | Ke (kernel) | `KeReleaseMutant` | 14 lines | none | — | — | — | no | todo |
| 132 | Ke (kernel) | `KeReleaseSemaphore` | 18 lines | none | HP3, HP4 | — | — | no | todo |
| 133 | Ke (kernel) | `KeRemoveByKeyDeviceQueue` | stub/log only | none | — | — | — | no | todo |
| 134 | Ke (kernel) | `KeRemoveDeviceQueue` | stub/log only | none | — | — | — | no | todo |
| 135 | Ke (kernel) | `KeRemoveEntryDeviceQueue` | stub/log only | none | — | — | — | no | todo |
| 136 | Ke (kernel) | `KeRemoveQueue` | stub/log only | none | — | — | — | no | todo |
| 137 | Ke (kernel) | `KeRemoveQueueDpc` | 16 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 138 | Ke (kernel) | `KeResetEvent` | 10 lines | none | HP3, HP4 | — | — | no | todo |
| 139 | Ke (kernel) | `KeRestoreFloatingPointState` | no-op / fixed value (from the sample) | none | — | — | HP1, HP2 | no | todo |
| 140 | Ke (kernel) | `KeResumeThread` | 7 lines | none | — | — | — | no | todo |
| 141 | Ke (kernel) | `KeRundownQueue` | stub/log only | none | — | — | — | no | todo |
| 142 | Ke (kernel) | `KeSaveFloatingPointState` | no-op / fixed value (from the sample) | none | — | — | HP1, HP2 | no | todo |
| 143 | Ke (kernel) | `KeSetBasePriorityThread` | 20 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 144 | Ke (kernel) | `KeSetDisableBoostThread` | stub/log only | none | — | — | — | no | todo |
| 145 | Ke (kernel) | `KeSetEvent` | 22 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 146 | Ke (kernel) | `KeSetEventBoostPriority` | 13 lines | none | HP3, HP4 | — | — | no | todo |
| 147 | Ke (kernel) | `KeSetPriorityProcess` | stub/log only | none | — | — | — | no | todo |
| 148 | Ke (kernel) | `KeSetPriorityThread` | 14 lines | none | HP3, HP4 | — | — | no | todo |
| 149 | Ke (kernel) | `KeSetTimer` | 4 lines | none | — | — | HP1, HP2 | no | todo |
| 150 | Ke (kernel) | `KeSetTimerEx` | 47 lines | none | — | — | HP2 | no | todo |
| 151 | Ke (kernel) | `KeStallExecutionProcessor` | 11 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 152 | Ke (kernel) | `KeSuspendThread` | 7 lines | none | — | — | — | no | todo |
| 153 | Ke (kernel) | `KeSynchronizeExecution` | 23 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 154 | Ke (kernel) | `KeSystemTime` | 5 lines | none | — | — | — | no | todo |
| 155 | Ke (kernel) | `KeTestAlertThread` | stub/log only | none | — | — | — | no | todo |
| 156 | Ke (kernel) | `KeTickCount` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | fixed 2026-12-21 in HP1 and HP2 (forward-only publish, first sample accepted near the wrap; `test_kernel_parts`); not in the other ports |
| 157 | Ke (kernel) | `KeTimeIncrement` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 158 | Ke (kernel) | `KeWaitForMultipleObjects` | 49 lines | none | HP3, HP4 | — | HP2 | no | todo |
| 159 | Ke (kernel) | `KeWaitForSingleObject` | 27 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 160 | Ke (kernel) | `KfRaiseIrql` | 12 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | HP3, HP4 | — | HP1, HP2 | no | todo |
| 161 | Ke (kernel) | `KfLowerIrql` | 22 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 162 | other | `KiBugCheckData` | 1 lines | none | — | — | — | no | todo |
| 163 | other | `KiUnlockDispatcherDatabase` | stub/log only | none | — | — | — | no | todo |
| 164 | other | `LaunchDataPage` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 165 | Mm (memory) | `MmAllocateContiguousMemory` | 11 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 166 | Mm (memory) | `MmAllocateContiguousMemoryEx` | 40 lines | none | — | — | HP1, HP2 | no | todo |
| 167 | Mm (memory) | `MmAllocateSystemMemory` | 19 lines | none | — | — | — | no | todo |
| 168 | Mm (memory) | `MmClaimGpuInstanceMemory` | 13 lines | none | — | — | HP1, HP2 | no | todo |
| 169 | Mm (memory) | `MmCreateKernelStack` | 9 lines | none | — | — | — | no | todo |
| 170 | Mm (memory) | `MmDeleteKernelStack` | 5 lines | none | — | — | — | no | todo |
| 171 | Mm (memory) | `MmFreeContiguousMemory` | 15 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | HP3, HP4 | — | HP1, HP2 | no | todo |
| 172 | Mm (memory) | `MmFreeSystemMemory` | 5 lines | none | — | — | — | no | todo |
| 173 | Mm (memory) | `MmGetPhysicalAddress` | 6 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | HP3, HP4 | — | HP1, HP2 | no | todo |
| 174 | Mm (memory) | `MmIsAddressValid` | 2 lines | none | — | — | — | no | todo |
| 175 | Mm (memory) | `MmLockUnlockBufferPages` | 4 lines | none | — | — | HP1, HP2 | no | todo |
| 176 | Mm (memory) | `MmLockUnlockPhysicalPage` | 3 lines | none | — | — | HP1, HP2 | no | todo |
| 177 | Mm (memory) | `MmMapIoSpace` | 11 lines | none | — | — | — | no | todo |
| 178 | Mm (memory) | `MmPersistContiguousMemory` | 2 lines | none | — | — | HP1, HP2 | no | todo |
| 179 | Mm (memory) | `MmQueryAddressProtect` | 8 lines | none | — | — | HP1, HP2 | no | todo |
| 180 | Mm (memory) | `MmQueryAllocationSize` | 6 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 181 | Mm (memory) | `MmQueryStatistics` | 16 lines | none | — | — | HP1 | no | todo |
| 182 | Mm (memory) | `MmSetAddressProtect` | 8 lines | none | — | — | HP1, HP2 | no | todo |
| 183 | Mm (memory) | `MmUnmapIoSpace` | 5 lines | none | — | — | — | no | todo |
| 184 | Nt (system calls) | `NtAllocateVirtualMemory` | 99 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 185 | Nt (system calls) | `NtCancelTimer` | 5 lines | none | — | — | — | no | todo |
| 186 | Nt (system calls) | `NtClearEvent` | 8 lines | none | — | — | HP1, HP2 | no | todo |
| 187 | Nt (system calls) | `NtClose` | 35 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 188 | Nt (system calls) | `NtCreateDirectoryObject` | 3 lines | none | — | — | — | no | todo |
| 189 | Nt (system calls) | `NtCreateEvent` | 32 lines | none | — | — | HP1, HP2 | no | todo |
| 190 | Nt (system calls) | `NtCreateFile` | 139 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 191 | Nt (system calls) | `NtCreateIoCompletion` | stub/log only | none | — | — | — | no | todo |
| 192 | Nt (system calls) | `NtCreateMutant` | 23 lines | none | — | — | — | no | todo |
| 193 | Nt (system calls) | `NtCreateSemaphore` | 23 lines | none | — | — | — | no | todo |
| 194 | Nt (system calls) | `NtCreateTimer` | 13 lines | none | HP4 | — | — | no | todo |
| 195 | Nt (system calls) | `NtDeleteFile` | 20 lines | none | — | — | — | no | todo |
| 196 | Nt (system calls) | `NtDeviceIoControlFile` | 105 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 197 | Nt (system calls) | `NtDuplicateObject` | 42 lines | none | — | — | — | no | todo |
| 198 | Nt (system calls) | `NtFlushBuffersFile` | 19 lines | none | — | — | HP1, HP2 | no | todo |
| 199 | Nt (system calls) | `NtFreeVirtualMemory` | 37 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 200 | Nt (system calls) | `NtFsControlFile` | 13 lines | none | — | — | HP1, HP2 | no | todo |
| 201 | Nt (system calls) | `NtOpenDirectoryObject` | stub/log only | none | — | — | — | no | todo |
| 202 | Nt (system calls) | `NtOpenFile` | 11 lines | none | — | — | HP1, HP2 | no | todo |
| 203 | Nt (system calls) | `NtOpenSymbolicLinkObject` | 7 lines | none | — | — | HP1, HP2 | no | todo |
| 204 | Nt (system calls) | `NtProtectVirtualMemory` | 14 lines | none | — | — | — | no | todo |
| 205 | Nt (system calls) | `NtPulseEvent` | 3 lines | none | — | — | HP2 | no | todo |
| 206 | Nt (system calls) | `NtQueueApcThread` | stub/log only | none | — | — | — | no | todo |
| 207 | Nt (system calls) | `NtQueryDirectoryFile` | 194 lines | none | — | — | HP1, HP2 | no | todo |
| 208 | Nt (system calls) | `NtQueryDirectoryObject` | stub/log only | none | — | — | — | no | todo |
| 209 | Nt (system calls) | `NtQueryEvent` | stub/log only | none | — | — | — | no | todo |
| 210 | Nt (system calls) | `NtQueryFullAttributesFile` | 48 lines | none | — | — | HP1 | no | todo |
| 211 | Nt (system calls) | `NtQueryInformationFile` | 148 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 212 | Nt (system calls) | `NtQueryIoCompletion` | stub/log only | none | — | — | — | no | todo |
| 213 | Nt (system calls) | `NtQueryMutant` | stub/log only | none | — | — | — | no | todo |
| 214 | Nt (system calls) | `NtQuerySemaphore` | stub/log only | none | — | — | — | no | todo |
| 215 | Nt (system calls) | `NtQuerySymbolicLinkObject` | 40 lines | none | — | — | HP1, HP2 | no | todo |
| 216 | Nt (system calls) | `NtQueryTimer` | stub/log only | none | — | — | — | no | todo |
| 217 | Nt (system calls) | `NtQueryVirtualMemory` | 60 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 218 | Nt (system calls) | `NtQueryVolumeInformationFile` | 73 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 219 | Nt (system calls) | `NtReadFile` | 125 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 220 | Nt (system calls) | `NtReadFileScatter` | stub/log only | none | — | — | — | no | todo |
| 221 | Nt (system calls) | `NtReleaseMutant` | 13 lines | none | — | — | — | no | todo |
| 222 | Nt (system calls) | `NtReleaseSemaphore` | 11 lines | none | — | — | — | no | todo |
| 223 | Nt (system calls) | `NtRemoveIoCompletion` | stub/log only | none | — | — | — | no | todo |
| 224 | Nt (system calls) | `NtResumeThread` | 14 lines | none | HP3, HP4 | — | HP2 | no | todo |
| 225 | Nt (system calls) | `NtSetEvent` | 20 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 226 | Nt (system calls) | `NtSetInformationFile` | 130 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 227 | Nt (system calls) | `NtSetIoCompletion` | stub/log only | none | — | — | — | no | todo |
| 228 | Nt (system calls) | `NtSetSystemTime` | 9 lines | none | — | — | — | no | todo |
| 229 | Nt (system calls) | `NtSetTimerEx` | stub/log only | none | HP4 | — | — | no | todo |
| 230 | Nt (system calls) | `NtSignalAndWaitForSingleObjectEx` | stub/log only | none | — | — | — | no | todo |
| 231 | Nt (system calls) | `NtSuspendThread` | 24 lines | none | HP3, HP4 | — | — | no | todo |
| 232 | Nt (system calls) | `NtUserIoApcDispatcher` | 22 lines | none | HP3, HP4 | — | — | no | todo |
| 233 | Nt (system calls) | `NtWaitForSingleObject` | 11 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 234 | Nt (system calls) | `NtWaitForSingleObjectEx` | 21 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 235 | Nt (system calls) | `NtWaitForMultipleObjectsEx` | 37 lines | none | HP3, HP4 | — | HP2 | no | todo |
| 236 | Nt (system calls) | `NtWriteFile` | 79 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 237 | Nt (system calls) | `NtWriteFileGather` | stub/log only | none | — | — | — | no | todo |
| 238 | Nt (system calls) | `NtYieldExecution` | 3 lines | none | — | — | — | no | todo |
| 239 | Ob (objects) | `ObCreateObject` | stub/log only | none | — | — | — | no | todo |
| 240 | Ob (objects) | `ObDirectoryObjectType` | 3 lines | none | — | — | — | no | todo |
| 241 | Ob (objects) | `ObInsertObject` | stub/log only | none | — | — | — | no | todo |
| 242 | Ob (objects) | `ObMakeTemporaryObject` | stub/log only | none | — | — | — | no | todo |
| 243 | Ob (objects) | `ObOpenObjectByName` | stub/log only | none | — | — | — | no | todo |
| 244 | Ob (objects) | `ObOpenObjectByPointer` | stub/log only | none | — | — | — | no | todo |
| 245 | Ob (objects) | `ObpObjectHandleTable` | 3 lines | none | — | — | — | no | todo |
| 246 | Ob (objects) | `ObReferenceObjectByHandle` | 44 lines | HP1, HP2, NFSU, NFSU2, FO | HP3, HP4, NFSU, NFSU2, FO | — | HP1, HP2 | no | todo |
| 247 | Ob (objects) | `ObReferenceObjectByName` | 26 lines | none | — | — | — | no | todo |
| 248 | Ob (objects) | `ObReferenceObjectByPointer` | stub/log only | none | — | — | — | no | todo |
| 249 | Ob (objects) | `ObSymbolicLinkObjectType` | 3 lines | none | — | — | — | no | todo |
| 250 | Ob (objects) | `ObfDereferenceObject` | 4 lines | none | — | — | HP1, HP2 | no | todo |
| 251 | Ob (objects) | `ObfReferenceObject` | 4 lines | none | — | — | — | no | todo |
| 252 | other | `PhyGetLinkState` | 3 lines | none | HP3, HP4 | — | — | no | todo |
| 253 | other | `PhyInitialize` | 5 lines | none | — | — | — | no | todo |
| 254 | Ps (threads) | `PsCreateSystemThread` | 50 lines | none | HP3, HP4, NFSU, NFSU2, FO | — | — | no | todo |
| 255 | Ps (threads) | `PsCreateSystemThreadEx` | 98 lines | HP3, HP4 | HP3, HP4, NFSU, NFSU2, FO | — | HP1, HP2 | no | todo |
| 256 | Ps (threads) | `PsQueryStatistics` | 4 lines | none | — | — | — | no | todo |
| 257 | Ps (threads) | `PsSetCreateThreadNotifyRoutine` | stub/log only | none | — | — | — | no | todo |
| 258 | Ps (threads) | `PsTerminateSystemThread` | 17 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 259 | Ps (threads) | `PsThreadObjectType` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 260 | Rtl (runtime lib) | `RtlAnsiStringToUnicodeString` | 68 lines | none | — | — | HP1 | no | todo |
| 261 | Rtl (runtime lib) | `RtlAppendStringToString` | 15 lines | none | — | — | — | no | todo |
| 262 | Rtl (runtime lib) | `RtlAppendUnicodeStringToString` | 15 lines | none | — | — | — | no | todo |
| 263 | Rtl (runtime lib) | `RtlAppendUnicodeToString` | 14 lines | none | — | — | — | no | todo |
| 264 | Rtl (runtime lib) | `RtlAssert` | 11 lines | none | — | — | — | no | todo |
| 265 | Rtl (runtime lib) | `RtlCaptureContext` | 4 lines | none | — | — | — | no | todo |
| 266 | Rtl (runtime lib) | `RtlCaptureStackBackTrace` | stub/log only | none | — | — | — | no | todo |
| 267 | Rtl (runtime lib) | `RtlCharToInteger` | 39 lines | none | — | — | — | no | todo |
| 268 | Rtl (runtime lib) | `RtlCompareMemory` | 16 lines | none | — | — | — | no | todo |
| 269 | Rtl (runtime lib) | `RtlCompareMemoryUlong` | 21 lines | none | — | — | HP1, HP2 | no | todo |
| 270 | Rtl (runtime lib) | `RtlCompareString` | 22 lines | none | — | — | — | no | todo |
| 271 | Rtl (runtime lib) | `RtlCompareUnicodeString` | 22 lines | none | — | — | — | no | todo |
| 272 | Rtl (runtime lib) | `RtlCopyString` | 14 lines | none | — | — | — | no | todo |
| 273 | Rtl (runtime lib) | `RtlCopyUnicodeString` | 14 lines | none | — | — | — | no | todo |
| 274 | Rtl (runtime lib) | `RtlCreateUnicodeString` | 13 lines | none | — | — | — | no | todo |
| 275 | Rtl (runtime lib) | `RtlDowncaseUnicodeChar` | 2 lines | none | — | — | — | no | todo |
| 276 | Rtl (runtime lib) | `RtlDowncaseUnicodeString` | 29 lines | none | — | — | — | no | todo |
| 277 | Rtl (runtime lib) | `RtlEnterCriticalSection` | 47 lines | none | — | — | HP1, HP2 | no | todo |
| 278 | Rtl (runtime lib) | `RtlEnterCriticalSectionAndRegion` | 2 lines | none | — | — | — | no | todo |
| 279 | Rtl (runtime lib) | `RtlEqualString` | 25 lines | none | — | — | HP1, HP2 | no | todo |
| 280 | Rtl (runtime lib) | `RtlEqualUnicodeString` | 21 lines | none | — | — | — | no | todo |
| 281 | Rtl (runtime lib) | `RtlExtendedIntegerMultiply` | 6 lines | none | — | — | — | no | todo |
| 282 | Rtl (runtime lib) | `RtlExtendedLargeIntegerDivide` | 19 lines | none | — | — | — | no | todo |
| 283 | Rtl (runtime lib) | `RtlExtendedMagicDivide` | 19 lines | none | — | — | — | no | todo |
| 284 | Rtl (runtime lib) | `RtlFillMemory` | 6 lines | none | — | — | — | no | todo |
| 285 | Rtl (runtime lib) | `RtlFillMemoryUlong` | 9 lines | none | — | — | — | no | todo |
| 286 | Rtl (runtime lib) | `RtlFreeAnsiString` | 13 lines | none | — | — | — | no | todo |
| 287 | Rtl (runtime lib) | `RtlFreeUnicodeString` | 10 lines | none | — | — | — | no | todo |
| 288 | Rtl (runtime lib) | `RtlGetCallersAddress` | 5 lines | none | — | — | — | no | todo |
| 289 | Rtl (runtime lib) | `RtlInitAnsiString` | 31 lines | none | — | — | HP1, HP2 | no | todo |
| 290 | Rtl (runtime lib) | `RtlInitUnicodeString` | 32 lines | none | — | — | — | no | todo |
| 291 | Rtl (runtime lib) | `RtlInitializeCriticalSection` | 4 lines | none | — | — | HP1, HP2 | no | todo |
| 292 | Rtl (runtime lib) | `RtlIntegerToChar` | 31 lines | none | — | — | — | no | todo |
| 293 | Rtl (runtime lib) | `RtlIntegerToUnicodeString` | 45 lines | none | — | — | — | no | todo |
| 294 | Rtl (runtime lib) | `RtlLeaveCriticalSection` | 10 lines | none | — | — | HP1, HP2 | no | todo |
| 295 | Rtl (runtime lib) | `RtlLeaveCriticalSectionAndRegion` | 2 lines | none | — | — | — | no | todo |
| 296 | Rtl (runtime lib) | `RtlLowerChar` | 2 lines | none | — | — | — | no | todo |
| 297 | Rtl (runtime lib) | `RtlMapGenericMask` | stub/log only | none | — | — | — | no | todo |
| 298 | Rtl (runtime lib) | `RtlMoveMemory` | 6 lines | none | — | — | — | no | todo |
| 299 | Rtl (runtime lib) | `RtlMultiByteToUnicodeN` | 14 lines | none | — | — | — | no | todo |
| 300 | Rtl (runtime lib) | `RtlMultiByteToUnicodeSize` | 9 lines | none | — | — | — | no | todo |
| 301 | Rtl (runtime lib) | `RtlNtStatusToDosError` | 48 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 302 | Rtl (runtime lib) | `RtlRaiseException` | 18 lines | none | — | — | HP1, HP2 | no | todo |
| 303 | Rtl (runtime lib) | `RtlRaiseStatus` | stub/log only | none | — | — | — | no | todo |
| 304 | Rtl (runtime lib) | `RtlTimeFieldsToTime` | 18 lines | none | — | — | HP1 | no | todo |
| 305 | Rtl (runtime lib) | `RtlTimeToTimeFields` | 20 lines | none | — | — | HP1 | no | todo |
| 306 | Rtl (runtime lib) | `RtlTryEnterCriticalSection` | 3 lines | none | — | — | — | no | todo |
| 307 | Rtl (runtime lib) | `RtlUlongByteSwap` | 5 lines | none | — | — | — | no | todo |
| 308 | Rtl (runtime lib) | `RtlUnicodeStringToAnsiString` | 71 lines | none | — | — | — | no | todo |
| 309 | Rtl (runtime lib) | `RtlUnicodeStringToInteger` | 54 lines | none | — | — | — | no | todo |
| 310 | Rtl (runtime lib) | `RtlUnicodeToMultiByteN` | 14 lines | none | — | — | — | no | todo |
| 311 | Rtl (runtime lib) | `RtlUnicodeToMultiByteSize` | 10 lines | none | — | — | — | no | todo |
| 312 | Rtl (runtime lib) | `RtlUnwind` | 50 lines | none | HP3, HP4 | — | HP1, HP2 | no | todo |
| 313 | Rtl (runtime lib) | `RtlUpcaseUnicodeChar` | 2 lines | none | — | — | — | no | todo |
| 314 | Rtl (runtime lib) | `RtlUpcaseUnicodeString` | 29 lines | none | — | — | — | no | todo |
| 315 | Rtl (runtime lib) | `RtlUpcaseUnicodeToMultiByteN` | 28 lines | none | — | — | — | no | todo |
| 316 | Rtl (runtime lib) | `RtlUpperChar` | 2 lines | none | — | — | — | no | todo |
| 317 | Rtl (runtime lib) | `RtlUpperString` | 20 lines | none | — | — | — | no | todo |
| 318 | Rtl (runtime lib) | `RtlUshortByteSwap` | implemented (byte swap) (from the sample) | none | — | — | — | no | todo |
| 319 | Rtl (runtime lib) | `RtlWalkFrameChain` | stub/log only | none | — | — | — | no | todo |
| 320 | Rtl (runtime lib) | `RtlZeroMemory` | 5 lines | none | — | — | — | no | todo |
| 321 | Xbox data | `XboxEEPROMKey` | 7 lines | none | — | — | — | no | todo |
| 322 | Xbox data | `XboxHardwareInfo` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 323 | Xbox data | `XboxHDKey` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 324 | Xbox data | `XboxKrnlVersion` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 325 | Xbox data | `XboxSignatureKey` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 326 | Xe (image) | `XeImageFileName` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1 | no | todo |
| 327 | Xe (image) | `XeLoadSection` | 10 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 328 | Xe (image) | `XeUnloadSection` | 9 lines | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 329 | other | `READ_PORT_BUFFER_UCHAR` | 6 lines | none | — | — | — | no | todo |
| 330 | other | `READ_PORT_BUFFER_USHORT` | 6 lines | none | — | — | — | no | todo |
| 331 | other | `READ_PORT_BUFFER_ULONG` | 6 lines | none | — | — | — | no | todo |
| 332 | other | `WRITE_PORT_BUFFER_UCHAR` | stub/log only | none | — | — | — | no | todo |
| 333 | other | `WRITE_PORT_BUFFER_USHORT` | 6 lines | none | — | — | — | no | todo |
| 334 | other | `WRITE_PORT_BUFFER_ULONG` | 6 lines | none | — | — | — | no | todo |
| 335 | Xc (crypto) | `XcSHAInit` | 12 lines | none | — | — | HP1, HP2 | no | todo |
| 336 | Xc (crypto) | `XcSHAUpdate` | 24 lines | none | — | — | HP1, HP2 | no | todo |
| 337 | Xc (crypto) | `XcSHAFinal` | 25 lines | none | — | — | HP1, HP2 | no | todo |
| 338 | Xc (crypto) | `XcRC4Key` | 19 lines | none | — | — | — | no | todo |
| 339 | Xc (crypto) | `XcRC4Crypt` | 16 lines | none | — | — | — | no | todo |
| 340 | Xc (crypto) | `XcHMAC` | 40 lines | none | — | — | HP1 | no | todo |
| 341 | Xc (crypto) | `XcPKEncPublic` | 7 lines | none | — | — | — | no | todo |
| 342 | Xc (crypto) | `XcPKDecPrivate` | 7 lines | none | — | — | — | no | todo |
| 343 | Xc (crypto) | `XcPKGetKeyLen` | 3 lines | none | — | — | — | no | todo |
| 344 | Xc (crypto) | `XcVerifyPKCS1Signature` | 7 lines | none | — | — | HP1 | no | todo |
| 345 | Xc (crypto) | `XcModExp` | 11 lines | none | — | — | — | no | todo |
| 346 | Xc (crypto) | `XcDESKeyParity` | 4 lines | none | — | — | — | no | todo |
| 347 | Xc (crypto) | `XcKeyTable` | 6 lines | none | — | — | — | no | todo |
| 348 | Xc (crypto) | `XcBlockCrypt` | 9 lines | none | — | — | — | no | todo |
| 349 | Xc (crypto) | `XcBlockCryptCBC` | 12 lines | none | — | — | — | no | todo |
| 350 | Xc (crypto) | `XcCryptService` | 4 lines | none | — | — | — | no | todo |
| 351 | Xc (crypto) | `XcUpdateCrypto` | 5 lines | none | — | — | — | no | todo |
| 352 | Rtl (runtime lib) | `RtlRip` | 11 lines | none | — | — | — | no | todo |
| 353 | Xbox data | `XboxLANKey` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | — | no | todo |
| 354 | Xbox data | `XboxAlternateSignatureKeys` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 355 | Xe (image) | `XePublicKeyData` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1 | no | todo |
| 356 | Hal | `HalBootSMCVideoMode` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 357 | other | `IdexChannelObject` | data | HP1, HP2, HP3, HP4, NFSU, NFSU2, FO | — | — | HP1, HP2 | no | todo |
| 358 | Hal | `HalIsResetOrShutdownPending` | 2 lines | none | — | — | HP2 | no | todo |
| 359 | Io | `IoMarkIrpMustComplete` | 3 lines | none | — | — | HP2 | no | todo |
| 360 | Hal | `HalInitiateShutdown` | 4 lines | none | — | — | HP1, HP2 | no | todo |
| 361 | Rtl (runtime lib) | `RtlSnprintf` | 13 lines | none | — | — | — | no | todo |
| 362 | Rtl (runtime lib) | `RtlSprintf` | 12 lines | none | — | — | — | no | todo |
| 363 | Rtl (runtime lib) | `RtlVsnprintf` | 10 lines | none | — | — | — | no | todo |
| 364 | Rtl (runtime lib) | `RtlVsprintf` | 9 lines | none | — | — | — | no | todo |
| 365 | Hal | `HalEnableSecureTrayEject` | stub/log only | none | — | — | — | no | todo |
| 366 | Hal | `HalWriteSMCScratchRegister` | stub/log only | none | — | — | — | no | todo |
| 374 | Mm (memory) | `MmDbgAllocateMemory` | 12 lines | none | — | — | — | no | todo |
| 375 | Mm (memory) | `MmDbgFreeMemory` | 3 lines | none | — | — | — | no | todo |
| 376 | Mm (memory) | `MmDbgQueryAvailablePages` | 1 lines | none | — | — | — | no | todo |
| 377 | Mm (memory) | `MmDbgReleaseAddress` | stub/log only | none | — | — | — | no | todo |
| 378 | Mm (memory) | `MmDbgWriteCheck` | stub/log only | none | — | — | — | no | todo |
