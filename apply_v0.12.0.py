"""Run in an extracted copy of your v0.11.0 application folder, not on GitHub directly."""
from pathlib import Path
import re
from html.parser import HTMLParser
p=Path(__file__).resolve().parent
index=p/'index.html'
if not index.exists(): raise SystemExit('Missing index.html. Copy this script and v0.12.0.js into your v0.11.0 source folder.')
s=index.read_text(encoding='utf-8')
if 'v0.12.0.js' not in s:
    match=re.search(r'<script\s+src=["\']ai\.js["\']\s*></script>',s,re.I)
    if not match: raise SystemExit('Could not find ai.js script tag. No changes made.')
    s=s[:match.end()]+'\n<script src="v0.12.0.js"></script>'+s[match.end():]
s=s.replace('v0.11.0','v0.12.0').replace('v0.10.0-dev','v0.12.0')
try:
    from bs4 import BeautifulSoup
    s=BeautifulSoup(s,'html.parser').prettify(formatter='minimal')
except ImportError:
    print('BeautifulSoup not installed: HTML updated but not reformatted.')
index.write_text(s,encoding='utf-8')
print('Updated index.html. Check and commit alongside v0.12.0.js.')
