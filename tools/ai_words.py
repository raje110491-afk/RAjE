"""ai_words.py — the ONE list of AI / automation words that must not appear in an output file (tools/work_rules/office.md
§6). Used by tools/office_check.py. (label, regex) pairs; Latin words match as whole words."""
import re

_LAT = r"(?<![A-Za-z])"
_LAT_END = r"(?![A-Za-z])"

AI_WORDS = [      # (label, regex)
    ("AI", re.compile(_LAT + r"A\.?I\.?" + _LAT_END)),
    ("Claude", re.compile(_LAT + r"Claude", re.I)),
    ("Anthropic", re.compile(r"Anthropic", re.I)),
    ("मॉडेल", re.compile(r"मॉडेल")),
    ("model", re.compile(_LAT + r"models?" + _LAT_END, re.I)),
    ("स्वयंचलित", re.compile(r"स्वयंचलित")),
    ("automatic", re.compile(_LAT + r"automatic", re.I)),
    ("engine", re.compile(_LAT + r"engines?" + _LAT_END, re.I)),
    ("प्रणालीने तयार", re.compile(r"प्रणालीने\s+तयार")),
    ("generated", re.compile(_LAT + r"generated" + _LAT_END, re.I)),
    ("LLM", re.compile(_LAT + r"LLMs?" + _LAT_END)),
    ("GPT", re.compile(_LAT + r"(?:Chat)?GPT", re.I)),
    ("Gemini", re.compile(_LAT + r"Gemini" + _LAT_END, re.I)),
]
