/** Saves a file of our own address. The browser does it, so a whole video never has to be in memory first. */
export const saveUrl = (url: string, name = ""): void => {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
};
