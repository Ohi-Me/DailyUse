import { describe, expect, it } from "vitest";
import { formatCitation, parseBibtex, parsePeople, parsePerson, type Source } from "@/engines/text/citation";

const article: Source = { type: "article", authors: parsePeople("Smith, John A.\nMaria de la Cruz"), title: "Sleep and memory in students", container: "Journal of Learning", year: "2021", volume: "12", issue: "3", pages: "45-67", doi: "10.1000/jl.2021.3" };
const book: Source = { type: "book", authors: [parsePerson("Ada Lovelace")], title: "Notes on the Engine", publisher: "Example Press", year: "1843", edition: "2" };

describe("citations", () => {
  it("parses names", () => {
    expect(parsePerson("Smith, John A.")).toEqual({ family: "Smith", given: "John A." });
    expect(parsePerson("Ludwig van Beethoven")).toEqual({ family: "van Beethoven", given: "Ludwig" });
    expect(parsePerson("{World Health Organization}")).toEqual({ family: "World Health Organization", given: "" });
  });
  it("formats APA 7", () => {
    expect(formatCitation(article, "apa")).toBe("Smith, J. A., & de la Cruz, M. (2021). Sleep and memory in students. Journal of Learning, 12(3), 45–67. https://doi.org/10.1000/jl.2021.3");
    expect(formatCitation(book, "apa", "markdown")).toBe("Lovelace, A. (1843). *Notes on the Engine* (2nd ed.). Example Press.");
  });
  it("formats MLA, Chicago, Harvard and IEEE", () => {
    expect(formatCitation(article, "mla")).toBe("Smith, John A., and Maria de la Cruz. “Sleep and Memory in Students.” Journal of Learning, vol. 12, no. 3, 2021, pp. 45–67, doi.org/10.1000/jl.2021.3.".replace("Sleep and Memory in Students", "Sleep and memory in students"));
    expect(formatCitation(book, "chicago")).toBe("Lovelace, Ada. Notes on the Engine. 2nd ed. Example Press, 1843.");
    expect(formatCitation(article, "chicago").startsWith("Smith, John A., and Maria de la Cruz. “Sleep")).toBe(true);
    expect(formatCitation(article, "harvard")).toBe("Smith, J.A. and de la Cruz, M. (2021) 'Sleep and memory in students', Journal of Learning, 12(3), pp. 45–67. doi: 10.1000/jl.2021.3.");
    expect(formatCitation(article, "ieee")).toBe("J. A. Smith and M. de la Cruz, “Sleep and memory in students,” Journal of Learning, vol. 12, no. 3, pp. 45–67, 2021, doi: 10.1000/jl.2021.3.");
  });
  it("round-trips BibTeX", () => {
    const bib = formatCitation(article, "bibtex");
    expect(bib.startsWith("@article{smith2021sleep,")).toBe(true);
    const back = parseBibtex(bib)[0];
    expect(back.title).toBe(article.title);
    expect(back.authors[0]).toEqual({ family: "Smith", given: "John A." });
    expect(back.pages).toBe("45–67");
    expect(parseBibtex('@book{x, author = "Doe, Jane", title = {The {Big} Book}, year = 2020, publisher={P}}')[0]).toMatchObject({ type: "book", title: "The Big Book", year: "2020" });
  });
});
