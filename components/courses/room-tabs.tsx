import { Tabs } from "radix-ui";

export function RoomTabs({ showAnnouncement }: { showAnnouncement: boolean }) {
  return (
    <Tabs.Root defaultValue={showAnnouncement ? "Ogłoszenia" : "Materiały"}>
      <Tabs.List
        aria-label="Sekcje pokoju"
        className="mb-3.5 flex gap-6 border-b border-rule mobile:justify-between mobile:gap-0 mobile:text-[13px] max-[360px]:text-xs"
      >
        {["Materiały", "Ogłoszenia", "Moje oceny"].map((label) => (
          <Tabs.Trigger
            key={label}
            value={label}
            className="justify-center gap-1.5 border-b-2 border-transparent px-1 py-3 font-semibold text-dim data-[state=active]:border-accent data-[state=active]:text-accent mobile:px-0"
          >
            {label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="Materiały">
        <p className="py-3 text-dim">W tym pokoju nie ma jeszcze materiałów.</p>
      </Tabs.Content>
      <Tabs.Content value="Ogłoszenia">
        <p className="py-3 text-dim">W tym pokoju nie ma jeszcze ogłoszeń.</p>
      </Tabs.Content>
      <Tabs.Content value="Moje oceny">
        <p className="py-3 text-dim">
          Nie masz jeszcze ocen z tego przedmiotu.
        </p>
      </Tabs.Content>
    </Tabs.Root>
  );
}
