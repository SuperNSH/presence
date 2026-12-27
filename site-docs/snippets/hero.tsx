import { signal, Text, View } from "nsh";
import { Presence } from "nsh-presence";

const open = signal(false);

export function Card() {
  return (
    <View class="gap-3 p-4">
      <Text role="button" onPress={() => open.set(!open())}>Toggle</Text>
      <Presence
        show={open()}
        style={{ opacity: 1, transitionProperty: "opacity", transitionDuration: 200 }}
        startingStyle={{ opacity: 0 }}
        endingStyle={{ opacity: 0 }}
      >
        <Text>Hello</Text>
      </Presence>
    </View>
  );
}
