export const href = (path: string) => `#/${path === "home" ? "" : path}`;

export const getHashRoute = () => location.hash.replace(/^#\/?/, "") || "home";

export const gridCount = (count: number) =>
  count <= 1 ? "1" : count === 2 || count === 4 ? "2" : "3";
