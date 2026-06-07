import urllib.request
import json
import re
import sys

# 1. Fetch Codeforces Problemset to get ratings
print("Fetching Codeforces problemset...")
req = urllib.request.Request("https://codeforces.com/api/problemset.problems")
try:
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode())
except Exception as e:
    print(f"Failed to fetch CF API: {e}")
    sys.exit(1)

if data.get("status") != "OK":
    print("CF API status not OK")
    sys.exit(1)

# Build a lookup dictionary: (contestId, index) -> rating
rating_map = {}
for p in data["result"]["problems"]:
    if "rating" in p:
        rating_map[f"{p['contestId']}/{p['index']}"] = p["rating"]

# 2. Read dsaSheets.ts
file_path = '/Users/mac7/LMS/Mirai_LMS/apps/student/src/data/dsaSheets.ts'
with open(file_path, 'r') as f:
    content = f.read()

# 3. Replace difficulty with rating for the CF sheet
def replacer(match):
    before_diff = match.group(1)
    url = match.group(2)
    after_url = match.group(3)
    
    # Extract contestId and index from URL
    # Example URL: https://codeforces.com/problemset/problem/1903/A
    cf_match = re.search(r'problem/(\d+)/([A-Z0-9]+)', url)
    rating = 800 # default
    if cf_match:
        contestId = cf_match.group(1)
        index = cf_match.group(2)
        key = f"{contestId}/{index}"
        rating = rating_map.get(key, 800)
    
    # We replace difficulty: 'Medium' with rating: 800
    # The regex match group 1 contains everything before difficulty
    return f"{before_diff} rating: {rating}, topic: 'Basic Programming', codeforcesUrl: '{url}'{after_url}"

# We want to match only lines inside harsh-bhaiya-cp sheet.
# The sheet has codeforcesUrl. So we can just find lines with codeforcesUrl and replace `difficulty: 'Medium'` with `rating`.
new_content = re.sub(
    r"({\s*id:\s*\d+,\s*title:\s*'.*?',)\s*difficulty:\s*'Medium',\s*topic:\s*'Basic Programming',\s*codeforcesUrl:\s*'([^']+)'(.*?})",
    replacer,
    content
)

with open(file_path, 'w') as f:
    f.write(new_content)

print("Updated dsaSheets.ts with ratings!")
