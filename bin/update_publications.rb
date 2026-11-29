#!/usr/bin/env ruby
# frozen_string_literal: true

# Merge a fresh DBLP BibTeX export into _bibliography/papers.bib.
#
#   ruby bin/update_publications.rb ../raw/6473-3-YYYY-MM.bib
#
# Rules:
#   * CoRR (arXiv) preprints are dropped because they duplicate formally published versions.
#   * Hand-maintained fields (`selected`, `award`) are carried over from the existing
#     papers.bib by citation key so representative-paper marks and awards survive the update.
#   * Prints a report and exits non-zero when the result would shrink below a sanity floor
#     (guards against truncated exports or a bot-check page saved as .bib).

TARGET = File.expand_path("../_bibliography/papers.bib", __dir__)
PRESERVED_FIELDS = %w[selected award].freeze
MIN_ENTRIES = 150

source = ARGV[0] or abort "usage: ruby bin/update_publications.rb <dblp-export.bib>"
File.exist?(source) or abort "source not found: #{source}"

def parse_bib(text)
  entries = {}
  order = []
  text.split(/^(?=@\w+\{)/).each do |chunk|
    key = chunk[/^@\w+\{([^,]+),/, 1]
    next unless key

    entries[key] = chunk.rstrip + "\n"
    order << key
  end
  [entries, order]
end

def corrpref?(entry)
  entry.match?(/^\s*journal\s*=\s*\{CoRR\}/i)
end

# Errata and corrections are not standalone publications; skip them. Guest editorial
# introductions are kept because they are cited as journal publications.
def non_publication?(entry)
  title = entry[/^\s*title\s*=\s*\{(.*?)\},?\s*$/mi, 1].to_s
  title.match?(/\A\s*(Erratum|Errata|Corrections? to)\b/i)
end

def field_line(entry, field)
  entry[/^\s*#{field}\s*=\s*\{.*?\},?\s*$/mi]
end

old_text = File.read(TARGET)
old_entries, = parse_bib(old_text)
new_entries, new_order = parse_bib(File.read(source))

abort "source has no entries (truncated export or bot-check page?)" if new_entries.empty?

kept = new_order.reject { |k| corrpref?(new_entries[k]) || non_publication?(new_entries[k]) }
dropped_corr = new_order.count { |k| corrpref?(new_entries[k]) }
dropped_errata = new_order.count { |k| !corrpref?(new_entries[k]) && non_publication?(new_entries[k]) }
added = kept - old_entries.keys
removed = old_entries.keys - kept
carried = 0

merged = kept.map do |key|
  entry = new_entries[key]
  old = old_entries[key]
  next entry unless old

  extra = PRESERVED_FIELDS.filter_map do |field|
    next if field_line(entry, field)

    line = field_line(old, field)
    next unless line

    carried += 1
    line.strip.sub(/\A/, "  ").sub(/,\s*\z/, "")
  end
  next entry if extra.empty?

  # Join with commas; the last preserved field becomes the entry's final field and stays bare.
  block = extra.each_with_index.map { |line, i| i == extra.size - 1 ? line : "#{line}," }.join("\n")
  # DBLP entries end with a bare `bibsource = {...}` line (no trailing comma). The preserved
  # fields are appended after it, so terminate that line with a comma first, then insert.
  entry = entry.sub(/^(  \w+\s*=\s*\{[^\n]*\})\n\}\s*\z/) { "#{$1},\n#{block}\n}\n" }
end

puts "DBLP export entries : #{new_entries.size}"
puts "CoRR preprints drop : #{dropped_corr}"
puts "Errata drop         : #{dropped_errata}"
puts "Kept (formal pubs)  : #{kept.size}"
puts "Previously in file  : #{old_entries.size}"
puts "Added               : #{added.size}"
added.each { |k| puts "  + #{k}" }
puts "Removed             : #{removed.size}"
removed.each { |k| puts "  - #{k}" }
puts "Preserved fields    : #{carried}"

abort "refusing to write: only #{kept.size} entries kept (sanity floor #{MIN_ENTRIES})" if kept.size < MIN_ENTRIES

if added.empty? && removed.empty?
  puts "No changes."
  exit 0
end

header = +"# Publications of Guangyu Sun, exported from DBLP (CoRR preprints filtered).\n"
header << "# Regenerate with: ruby bin/update_publications.rb <dblp-export.bib>\n\n"
File.write(TARGET, header + merged.join("\n"))
puts "Wrote #{TARGET} (#{kept.size} entries)"
