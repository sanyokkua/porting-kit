// SPDX-License-Identifier: MIT
// Functions that run in the page. Each returns what is wrong, so a good page gives an empty list.

/** Text, buttons and pictures that lie outside the screen or are cut off by a box around them. */
export function cutOff(): string[] {
  /** Only for screen readers: .vh, and on phones the head of a table. */
  const isHidden = (element: Element) =>
    element.closest('.vh') !== null ||
    getComputedStyle(element.closest('thead') ?? element).clipPath !== 'none';

  const found = new Set<string>();
  const say = (element: Element, what: string) =>
    found.add(
      `${what}: ${element.localName}.${element.className} "${(element.textContent || '').trim().slice(0, 40)}"`,
    );

  /** What can be seen of the content of an element; anything can when it is in a box that scrolls. */
  const visible = (element: Element) => {
    const box = { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };
    for (let around: Element | null = element; around; around = around.parentElement) {
      if (around === document.body) {
        box.left = Math.max(box.left, 0);
        box.right = Math.min(box.right, document.documentElement.clientWidth);
        break;
      }
      const { overflowX } = getComputedStyle(around);
      if (/auto|scroll/.test(overflowX)) break;
      if (overflowX === 'visible') continue;
      const { left, right, top, bottom } = around.getBoundingClientRect();
      box.left = Math.max(box.left, left);
      box.right = Math.min(box.right, right);
      box.top = Math.max(box.top, top);
      box.bottom = Math.min(box.bottom, bottom);
    }
    return box;
  };
  const isOut = (rect: DOMRect, box: ReturnType<typeof visible>) =>
    rect.left < box.left - 1 ||
    rect.right > box.right + 1 ||
    rect.top < box.top - 1 ||
    rect.bottom > box.bottom + 1;

  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const element = texts.currentNode.parentElement;
    if (!element?.checkVisibility() || isHidden(element) || !texts.currentNode.nodeValue?.trim())
      continue;
    const range = document.createRange();
    range.selectNodeContents(texts.currentNode);
    const box = visible(element);
    if ([...range.getClientRects()].some((rect) => isOut(rect, box))) say(element, 'text');
  }
  for (const element of document.querySelectorAll('a, button, input, summary, table')) {
    if (!element.checkVisibility() || element.matches('.skip')) continue;
    if (isOut(element.getBoundingClientRect(), visible(element))) say(element, 'control');
  }
  for (const element of document.querySelectorAll('body *')) {
    // The pictures of a game and the years scroll sideways on phones, on purpose
    if (element.matches('.row, .fc-year') || isHidden(element) || !element.checkVisibility())
      continue;
    const scrolls = /auto|scroll/.test(getComputedStyle(element).overflowX);
    if (scrolls && element.scrollWidth > element.clientWidth + 1) say(element, 'scrolls sideways');
  }
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) {
    found.add('the page scrolls sideways');
  }
  return [...found];
}

/** Links and buttons smaller than 44 x 44 px. Links within a running text may be smaller. */
export function smallTargets(): string[] {
  const isInText = (element: Element) => {
    if (getComputedStyle(element).display !== 'inline') return false;
    const words = element.closest('p, li, dd')?.cloneNode(true) as Element | undefined;
    for (const link of words?.querySelectorAll('a') ?? []) link.remove();
    return /\w/.test(words?.textContent ?? '');
  };
  return [...document.querySelectorAll('a, button, input, summary')]
    .filter((element) => element.checkVisibility() && !isInText(element))
    .flatMap((element) => {
      // The link of a card covers all of it
      const target = element.matches('.card h3 a') ? element.closest('.card') : element;
      const { width, height } = (target ?? element).getBoundingClientRect();
      if (width >= 43.9 && height >= 43.9) return [];
      const name = element.getAttribute('aria-label') ?? element.textContent;
      return [`${String(width)} x ${String(height)}: ${element.localName} "${name}"`];
    });
}

/** Pictures that are not there, or not yet: asks also for those that would load later. */
export function missingPictures(): string[] {
  const pictures = [...document.images];
  for (const picture of pictures) picture.loading = 'eager';
  return pictures
    .filter((picture) => !picture.complete || picture.naturalWidth === 0)
    .map((picture) => picture.currentSrc || picture.src);
}
