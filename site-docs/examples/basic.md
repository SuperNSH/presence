---
title: Fading card
summary: A button that shows and hides a card with a fade and slide.
---

```tsx
import { mount, signal, Text, View } from "nsh";
import { Presence } from "nsh-presence";

const card = signal(false);
const shown = { opacity: 1, translateY: 0, transitionProperty: "opacity, transform", transitionDuration: 240 };
const hidden = { opacity: 0, translateY: 16, transitionProperty: "opacity, transform", transitionDuration: 240 };

function App() {
  return (
    <View class="flex-1 gap-4 p-6">
      <Text role="button" onPress={() => card.set(!card())} class="text-foreground">
        {card() ? "Hide card" : "Show card"}
      </Text>
      <Presence show={card()} style={shown} startingStyle={hidden} endingStyle={hidden}>
        <View class="rounded-(--radius) bg-muted p-4">
          <Text class="text-foreground">A card that fades and slides</Text>
        </View>
      </Presence>
    </View>
  );
}

mount(App);
```

The repository's [demo](https://github.com/SuperNSH/presence/blob/master/examples/demo/App.tsx) adds a second card that can be toggled quickly, and [examples/rust-app](https://github.com/SuperNSH/presence/blob/master/examples/rust-app/src/lib.rs) does the same kind of screen in Rust.
