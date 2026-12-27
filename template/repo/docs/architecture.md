# Architecture

How the port works. Building it: [Development](development.md). Facts about one game: [game notes](games/@GAME_ID@.md). <!-- one game -->
How the port works. Building it: [Development](development.md). Facts about one game: [its notes](README.md#for-developers-and-ai-agents). <!-- several games -->

## In short

TODO(port): five to eight sentences. The game's program was written for the @PLATFORM_NAME@. The installer translates it once into C/C++
and compiles it for the Mac. The runtime answers what the program asks of the console: files, threads, graphics, sound,
controllers. Hand-written code changes only what a Mac needs.

## From your disc to the app

Once, when the player installs:

```mermaid
flowchart LR
    ISO["disc image<br/>(@PLATFORM_NAME@)"] -->|"check, copy"| GAME["the disc's files"]
    GAME -->|"the game's program"| RC["translator"]
    RC --> SRC["the program as C/C++"]
    SRC --> CLANG["clang<br/>(Command Line Tools)"]
    KIT["from the installer: runtime,<br/>settings menu, libraries"] --> CLANG
    CLANG --> APP["the app"]
    GAME -->|"title picture"| APP
```

## While you play

```mermaid
flowchart TB
    INPUT["controller, keyboard"] --> MENU["settings menu"]
    INPUT --> CODE["the game's program<br/>and hand-written parts"]
    CODE --> SYS["system: files, threads, time"]
    CODE --> GFX["graphics"]
    CODE --> SND["sound"]
    GFX --> SCREEN["screen"]
    MENU --> SCREEN
```

TODO(port): make the diagram match this port; name the threads and which code runs on each.

## Parts

| Part | Where | What it does |
|---|---|---|
| Translator | TODO(port) | |
| System | TODO(port) | |
| Graphics | TODO(port) | |
| Sound | TODO(port) | |
| Settings menu | `overlay/`, `games/<id>/options.cpp` | |
| Installer | `installer/`, `mac/` | |

The files listed in `kit.lock` are the porting kit's and are the same in every port.

## Different from the console

TODO(port): what the port changes on purpose, and what it does not do.
