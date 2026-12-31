// Keeps dragged rows on the vertical axis (same as @dnd-kit/modifiers'
// restrictToVerticalAxis, without the extra dependency).
export const restrictToVerticalAxis = ({ transform }) => ({
  ...transform,
  x: 0,
});
