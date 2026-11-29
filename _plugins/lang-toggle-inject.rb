# Bilingual language support: set the language before first paint to avoid a flash
# where both the English and Chinese copies are visible until the deferred toggle
# script runs at the end of <body>.
#
# The inline snippet in <head> reads the saved preference (default: English) and tags
# <html data-lang="..."> immediately. A tiny stylesheet then hides the other language,
# so the very first rendered frame already shows a single language. The full toggle
# script at the end of <body> only needs to flip that attribute.

INLINE_HEAD = <<~HTML.freeze
  <style>
  .lang-en, .lang-zh { display: none; }
  html[data-lang="en"] .lang-en, html[data-lang="zh"] .lang-zh { display: revert; }
  html:not([data-lang]) .lang-en { display: revert; }
  </style>
  <script>
  (function () {
    try {
      var lang = localStorage.getItem("preferred-lang") === "zh" ? "zh" : "en";
      document.documentElement.setAttribute("data-lang", lang);
    } catch (e) {
      document.documentElement.setAttribute("data-lang", "en");
    }
  })();
  </script>
HTML

def with_language_support!(output, baseurl)
  output = output.sub("</head>", "#{INLINE_HEAD}\n</head>") if output.include?("</head>")
  output.sub("</body>", "<script src=\"#{baseurl}/assets/js/lang-toggle.js?v=4\"></script>\n</body>")
end

Jekyll::Hooks.register :pages, :post_render do |page|
  next unless page.output && page.output.include?("</body>")

  page.output = with_language_support!(page.output, page.site.config["baseurl"] || "")
end

Jekyll::Hooks.register :documents, :post_render do |document|
  next unless document.output && document.output.include?("</body>")

  document.output = with_language_support!(document.output, document.site.config["baseurl"] || "")
end
