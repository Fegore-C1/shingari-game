// Quiet scenes between the actions: one painted picture, a slow camera and a few
// lines. A new scene is a new entry, ui/story.js plays all of them.
// from, to: which part of the picture the camera shows first and last, as [across,
// down, zoom]. 0 is the left or upper edge and 1 the opposite one. seconds:
// length, at most 15. lines: who speaks from which second to which, "radio" opens
// with the sound of a call.
export const scenes = {
  opening: {
    // From the bay back into the hangar, where the transports get ready.
    picture: 'art/story-base.webp',
    from: [.3, .36, 1.5], to: [.5, .3, 1],
    seconds: 13,
    lines: [
      { at: 1.7, until: 6.3, who: 'Kontrollpunkt Süd', radio: true, words: 'Zentrale, hier Kontrollpunkt Süd. Bewaffnete Trupps nähern sich über die Küstenstraße.' },
      { at: 6.7, until: 12.4, who: 'Einsatzzentrale', radio: true, words: 'Verstanden. Über diese Straße kommen Lebensmittel und Medikamente in die Stadt. Wir schicken einen Trupp.' }
    ]
  }
};

// Made by tools/klang.py. Places in the file as [start, length] in seconds.
export const sounds = { file: 'sound/harbour.mp3', harbour: [0, 15], call: [16, .5] };
