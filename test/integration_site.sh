#!/usr/bin/env bash
set -euo pipefail

tmp_dir="$(mktemp -d)"
cleanup() {
  rm -rf "${tmp_dir}"
}
trap cleanup EXIT

site_dir="${tmp_dir}/site"
JEKYLL_ENV=production bundle exec jekyll build -d "${site_dir}" --quiet

required_files=(
  index.html
  news/index.html
  publications/index.html
  cv/index.html
  teaching/index.html
  news/2025-11-01-pact2025/index.html
  teachings/advanced-chip-architecture/index.html
  assets/img/prof_pic.jpg
  assets/js/lang-toggle.js
  sitemap.xml
)
for file in "${required_files[@]}"; do
  if [ ! -f "${site_dir}/${file}" ]; then
    echo "required site output missing: ${file}" >&2
    exit 1
  fi
done

forbidden_files=(
  blog/index.html
  projects/index.html
  books/index.html
  people/index.html
  repositories/index.html
  plugins/index.html
  AGENTS.md
  CLAUDE.md
  requirements.txt
  test/style_contract.js
  assets/rendercv/design.yaml
  assets/rendercv/locale.yaml
  assets/rendercv/settings.yaml
  assets/json/resume.json
  assets/jupyter/blog.ipynb.html
  assets/rendercv/rendercv_output/Albert_Einstein_CV.pdf
)
for file in "${forbidden_files[@]}"; do
  if [ -e "${site_dir}/${file}" ]; then
    echo "forbidden template/development output found: ${file}" >&2
    exit 1
  fi
done

grep -q 'Guangyu Sun' "${site_dir}/index.html"
grep -q 'Domain-Specific Computing' "${site_dir}/index.html"
grep -q 'lang-en' "${site_dir}/index.html"
grep -q 'lang-zh' "${site_dir}/index.html"
grep -q 'assets/js/lang-toggle.js' "${site_dir}/index.html"
# Language must be decided in <head> before first paint; otherwise both EN and ZH flash.
head_end=$(grep -bo '</head>' "${site_dir}/index.html" | head -1 | cut -d: -f1)
head_part=$(head -c "${head_end}" "${site_dir}/index.html")
grep -q 'data-lang' <<<"${head_part}"
grep -q 'preferred-lang' <<<"${head_part}"
grep -q 'html\[data-lang="en"\] .lang-en' <<<"${head_part}"
grep -q 'Guangyu Sun' "${site_dir}/publications/index.html"
grep -q 'COMET' "${site_dir}/publications/index.html"
grep -q 'Education' "${site_dir}/cv/index.html"
grep -q 'Experience' "${site_dir}/cv/index.html"
grep -q 'Awards' "${site_dir}/cv/index.html"
grep -q 'Computer Architecture and Intelligent Chip Design' "${site_dir}/teaching/index.html"

if grep -q 'data-toggle="popover"' _layouts/bib.liquid; then
  echo "legacy Bootstrap popover markup remains in publication override" >&2
  exit 1
fi
grep -q 'popovertarget=' _layouts/bib.liquid
grep -q 'to_time_preserves_timezone = true' _plugins/active_support_time.rb
if grep -q "gem 'jekyll-get-json'" Gemfile; then
  echo "unused jekyll-get-json dependency remains in Gemfile" >&2
  exit 1
fi

for route_family in blog projects books people repositories plugins; do
  if grep -q "/${route_family}/" "${site_dir}/sitemap.xml"; then
    echo "removed route family remains in sitemap: ${route_family}" >&2
    exit 1
  fi
done

echo "personal site integration checks passed"
