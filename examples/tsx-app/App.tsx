import { mount, signal, Text, View } from "nsh";
import { Presence } from "nsh-presence";

const fadeOut = { opacity: 0, transitionProperty: "opacity", transitionDuration: 300 };
const shown = { opacity: 1, transitionProperty: "opacity", transitionDuration: 300 };

const open = signal(true);
const exits = signal(0);
const plainOpen = signal(true);
const heldOpen = signal(true);
const held = signal(true);
const heldExits = signal(0);
const entering = signal(false);
const appearing = signal(false);
const clear = { opacity: 0 };
const keyedOpen = signal(true);
const keyedExits = signal(0);
const endlessOpen = signal(true);
const pinged = { animationName: "ping", animationDuration: 600, animationIterationCount: 1 } as const;
const spinning = { animationName: "spin" } as const;

function App() {
  return (
    <View class="flex-1 gap-3 p-4">
      <Text testID="exits" class="text-foreground">{"exits " + exits()}</Text>
      <Text testID="toggle" role="button" onPress={() => open.set(!open())} class="text-foreground">Toggle</Text>
      <Presence
        show={open()}
        style={shown}
        endingStyle={fadeOut}
        onExitComplete={() => exits.set(exits() + 1)}
      >
        <Text testID="card" class="text-foreground">card</Text>
      </Presence>
      <Text testID="plain-toggle" role="button" onPress={() => plainOpen.set(!plainOpen())} class="text-foreground">Plain</Text>
      <Presence show={plainOpen()}>
        <Text testID="plain" class="text-foreground">plain</Text>
      </Presence>
      <Text testID="held-exits" class="text-foreground">{"held exits " + heldExits()}</Text>
      <Text testID="held-hide" role="button" onPress={() => heldOpen.set(false)} class="text-foreground">Hide held</Text>
      <Text testID="held-drop" role="button" onPress={() => held.set(false)} class="text-foreground">Drop held</Text>
      {held() && (
        <Presence
          show={heldOpen()}
          style={shown}
          endingStyle={fadeOut}
          onExitComplete={() => heldExits.set(heldExits() + 1)}
        >
          <Text testID="held" class="text-foreground">held</Text>
        </Presence>
      )}
      <Text testID="keyed-exits" class="text-foreground">{"keyed exits " + keyedExits()}</Text>
      <Text testID="keyed-toggle" role="button" onPress={() => keyedOpen.set(false)} class="text-foreground">Hide keyed</Text>
      <Presence show={keyedOpen()} endingStyle={pinged} onExitComplete={() => keyedExits.set(keyedExits() + 1)}>
        <View testID="keyed"><Text class="text-foreground">keyed</Text></View>
      </Presence>
      <Text testID="endless-toggle" role="button" onPress={() => endlessOpen.set(false)} class="text-foreground">Hide endless</Text>
      <Presence show={endlessOpen()} endingStyle={spinning}>
        <View testID="endless"><Text class="text-foreground">endless</Text></View>
      </Presence>
      <Text testID="enter" role="button" onPress={() => entering.set(true)} class="text-foreground">Enter</Text>
      <Presence show={entering()} startingStyle={clear}>
        <View testID="entering"><Text class="text-foreground">entering</Text></View>
      </Presence>
      <Text testID="appear" role="button" onPress={() => appearing.set(true)} class="text-foreground">Appear</Text>
      {appearing() && (
        <View>
          <Presence show appear startingStyle={clear}>
            <View testID="appears"><Text class="text-foreground">appears</Text></View>
          </Presence>
          <Presence show startingStyle={clear}>
            <View testID="stays"><Text class="text-foreground">stays</Text></View>
          </Presence>
        </View>
      )}
    </View>
  );
}

mount(App);
