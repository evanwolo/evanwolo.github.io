param([switch]$Check)

$ErrorActionPreference = 'Stop'
function Escape($value) { [System.Net.WebUtility]::HtmlEncode([string]$value) }
$githubIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 .7A11.5 11.5 0 0 0 8.36 23.1c.58.1.79-.25.79-.56v-2.23c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.75.4-1.27.74-1.56-2.57-.3-5.27-1.29-5.27-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.75 0c2.19-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.71 5.39-5.29 5.68.42.36.79 1.06.79 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z"/></svg>'
$projects = ConvertFrom-Json ([IO.File]::ReadAllText("$PSScriptRoot/projects.json"))
$rows = for ($i = 0; $i -lt $projects.Count; $i++) {
  $p = $projects[$i]
  if (!$p.id -or !$p.name -or !$p.description) { throw 'Projects require id, name, and description' }
  $displayName = $p.name
  $summary = if ($p.summary) { $p.summary } else { $p.description }
  $tags = foreach ($tag in $p.tags) { '<span class="project-tag">' + (Escape $tag) + '</span>' }
  $icons = foreach ($tech in $p.technologies) {
    if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot $tech.icon) -PathType Leaf)) { throw "Missing icon: $($tech.icon)" }
    '<img width="20" height="20" src="' + (Escape $tech.icon) + '" alt="' + (Escape $tech.name) + '" title="' + (Escape $tech.name) + '">'
  }
  $sections = foreach ($item in @(@('Why I built it', $p.problem), @('What I built', $p.contribution), @('How it turned out', $p.outcome))) {
    if ($item[1]) { '<div class="case-section"><h4>' + $item[0] + '</h4><p>' + (Escape $item[1]) + '</p></div>' }
  }
  $technicalItems = if ($p.technicalDetails) { $p.technicalDetails } else { $p.highlights }
  $technical = foreach ($item in $technicalItems) { '<li>' + (Escape $item) + '</li>' }
  $overview = foreach ($item in $p.overview) { '<p>' + (Escape $item) + '</p>' }
  $link = if ($p.repository) { '<a class="repository-link" href="' + (Escape $p.repository) + '" aria-label="View ' + (Escape $displayName) + ' repository on GitHub" title="View repository on GitHub">' + $githubIcon + '<span>View repository</span></a>' }
  $note = if ($p.resultsNote) { '<p class="results-note">' + (Escape $p.resultsNote) + '</p>' }
  $context = if ($p.context) { '<p class="project-context">' + (Escape $p.context) + '</p>' }
  $tools = if ($p.methods) { $p.methods } else { ($p.technologies.name -join ' / ') }
  @"
<details class="project" name="projects" id="$(Escape $p.id)">
  <summary><span class="number">$('{0:D2}' -f ($i + 1))</span><span class="project-heading"><span class="project-title">$(Escape $displayName)</span><span class="technologies">$($icons -join '')</span><span class="project-summary">$(Escape $summary)</span><span class="project-tags">$($tags -join '')</span></span><span class="indicator" aria-hidden="true">+</span></summary>
  <div class="project-body">
    <h3 class="project-full-title">$(Escape $p.name)</h3>
    $link
    $context
    $($sections -join "`n")
    $note
    <p class="project-context"><strong>Technologies &amp; methods</strong><br>$(Escape $tools)</p>
    <details class="technical-details"><summary>Technical details</summary><div><p>$(Escape $p.description)</p>$($overview -join '')<ul>$($technical -join '')</ul></div></details>
  </div>
</details>
"@
}
$content = '<!-- PROJECTS:START -->' + "`n" + ($rows -join "`n") + "`n<!-- PROJECTS:END -->"
$path = "$PSScriptRoot/index.html"
$html = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'templates/index.html'))
if ($html -notmatch '(?s)<!-- PROJECTS:START -->.*?<!-- PROJECTS:END -->') { throw 'Missing project markers' }
$html = [regex]::Replace($html, '(?s)<!-- PROJECTS:START -->.*?<!-- PROJECTS:END -->', [System.Text.RegularExpressions.MatchEvaluator]{ param($match) $content })
$posts = @(ConvertFrom-Json ([IO.File]::ReadAllText("$PSScriptRoot/posts.json")) | ForEach-Object { $_ })
$posts = @($posts | Sort-Object date -Descending)
$postRows = for ($i = 0; $i -lt $posts.Count; $i++) {
  $post = $posts[$i]
  if (!$post.id -or !$post.title -or !$post.date -or !$post.paragraphs.Count) { throw 'Posts require id, title, date, and paragraphs' }
  $date = [datetime]::ParseExact($post.date, 'yyyy-MM-dd', [cultureinfo]::InvariantCulture)
  $tags = foreach ($tag in $post.tags) { '<span class="project-tag">' + (Escape $tag) + '</span>' }
  $paragraphs = foreach ($paragraph in $post.paragraphs) { '<p>' + (Escape $paragraph) + '</p>' }
  @"
<article class="feed-entry" id="post-$(Escape $post.id)" aria-labelledby="post-title-$(Escape $post.id)">
  <time class="feed-date" datetime="$(Escape $post.date)">$($date.ToString('dd MMM yyyy', [cultureinfo]::InvariantCulture))</time>
  <div class="feed-content"><div class="project-tags">$($tags -join '')</div><h3 id="post-title-$(Escape $post.id)">$(Escape $post.title)</h3><p class="feed-summary">$(Escape $post.summary)</p><details class="feed-details"><summary>Read entry</summary><div class="post-body">$($paragraphs -join "`n")</div></details></div>
</article>
"@
}
$postContent = if ($posts.Count) { '<div class="news-feed">' + ($postRows -join "`n") + '</div>' } else { '<div class="feed-empty"><span class="feed-marker" aria-hidden="true"></span><p>No entries yet.<span>Project notes and updates will appear here.</span></p></div>' }
$blog = '<!-- BLOG:START -->' + "`n" + '<h2 id="blog-heading" class="index-heading">Blog <span>Latest updates / ' + ('{0:D2}' -f $posts.Count) + '</span></h2>' + "`n" + $postContent + "`n<!-- BLOG:END -->"
if ($html -notmatch '(?s)<!-- BLOG:START -->.*?<!-- BLOG:END -->') { throw 'Missing blog markers' }
$html = [regex]::Replace($html, '(?s)<!-- BLOG:START -->.*?<!-- BLOG:END -->', [System.Text.RegularExpressions.MatchEvaluator]{ param($match) $blog })
$html = $html.Replace("`r`n", "`n")
$html = [regex]::Replace($html, '[ \t]+(?=\r?$)', '', 'Multiline')
if ($Check) {
  if (!(Test-Path -LiteralPath $path -PathType Leaf) -or [IO.File]::ReadAllText($path) -cne $html) {
    throw 'index.html is out of date. Run ./build.ps1 and commit the regenerated page.'
  }
  Write-Output 'Generated index.html is up to date.'
} else {
  [IO.File]::WriteAllText($path, $html)
}
Write-Output "Rendered $($projects.Count) static project entries."
Write-Output "Rendered $($posts.Count) static blog entries."
