import { textToHtml, htmlToText } from "../richText";

test("textToHtml: mỗi dòng một <p>, dòng trống là <p><br></p>", () => {
  expect(textToHtml("dòng một\n\ndòng ba")).toBe("<p>dòng một</p><p><br></p><p>dòng ba</p>");
});

test("textToHtml: escape < & và dấu nháy, không sinh thẻ lạ", () => {
  const html = textToHtml('a < b & <script>x</script> "q" \'r\'');
  expect(html).toBe("<p>a &lt; b &amp; &lt;script&gt;x&lt;/script&gt; &quot;q&quot; &#39;r&#39;</p>");
  const doc = new DOMParser().parseFromString(html, "text/html");
  expect(doc.querySelector("script")).toBeNull();
});

test("textToHtml: rỗng và CRLF", () => {
  expect(textToHtml("")).toBe("");
  expect(textToHtml(null)).toBe("");
  expect(textToHtml("a\r\nb")).toBe("<p>a</p><p>b</p>");
});

test("htmlToText: đầu vào kiểu quill", () => {
  expect(htmlToText("<p>dòng một</p><p><br></p><p>dòng <strong>ba</strong></p>")).toBe("dòng một\n\ndòng ba");
  expect(htmlToText("<p>x &amp; y &lt;z&gt;</p>")).toBe("x & y <z>");
  expect(htmlToText("")).toBe("");
  expect(htmlToText(undefined)).toBe("");
});

test("htmlToText không thực thi thẻ", () => {
  expect(htmlToText('<p><img src=x onerror="window.__pwn=1"></p>')).toBe("");
  expect(window.__pwn).toBeUndefined();
});

test("khứ hồi văn bản có ký tự đặc biệt và dòng trống", () => {
  const t = "một & hai\n\n<ba> \"bốn\"";
  expect(htmlToText(textToHtml(t))).toBe(t);
});

test("kết quả tách được cùng các dòng khi đọc bằng <p>", () => {
  const doc = new DOMParser().parseFromString(textToHtml("a\n\nb"), "text/html");
  const lines = Array.from(doc.querySelectorAll("p")).map((p) => p.textContent.trim()).filter(Boolean);
  expect(lines).toEqual(["a", "b"]);
});
