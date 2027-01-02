/** What sets each Directory apart: its `Browse` message keys and its Category band. */
export const directoryLook = {
  '/things-to-do': {
    title: 'things',
    count: 'thingsToDoCount',
    search: 'searchThingsToDo',
    band: 'bg-sky',
    mascot: { src: '/art/tortoise.svg', height: 68 },
  },
  '/resources': {
    title: 'familyResources',
    count: 'count',
    search: 'searchResources',
    band: 'bg-tile-green',
    mascot: { src: '/art/sun.svg', height: 94 },
  },
} as const
