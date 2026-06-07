raw_text = """
done	https://codeforces.com/problemset/problem/1903/A					Halloumi Boxes	
done	https://codeforces.com/problemset/problem/1777/A					Everybody Likes Good Arrays!	
done	https://codeforces.com/problemset/problem/1783/A					Make It Beautiful	
done	https://codeforces.com/problemset/problem/1788/A					One and Two	
done	https://codeforces.com/problemset/problem/1789/A					Puff’s Problem	
done	https://codeforces.com/problemset/problem/1791/C					Prepend and Append	
done	https://codeforces.com/problemset/problem/1805/A					We Need the Zero	
done	https://codeforces.com/problemset/problem/1806/A					Walking Master	
done	https://codeforces.com/problemset/problem/1814/A					Prime Choice	
done	https://codeforces.com/problemset/problem/1829/B					Blank Space	
done	https://codeforces.com/problemset/problem/1831/A					Twin Permutations	
done	https://codeforces.com/problemset/problem/1834/A					Converting to Zero	
done	https://codeforces.com/problemset/problem/1837/A					Grass Field	
done	https://codeforces.com/problemset/problem/1845/A					Forbidden Integer	
done	https://codeforces.com/problemset/problem/1853/A					Desorting	
done	https://codeforces.com/problemset/problem/1857/A					Array Coloring	
done	https://codeforces.com/problemset/problem/1858/A					Buttons	
done	https://codeforces.com/problemset/problem/1859/A					Tokitsukaze and Strange Inequality	
done	https://codeforces.com/problemset/problem/1862/B					Rudolf and Tic-Tac-Toe	
done	https://codeforces.com/problemset/problem/1866/A					To My Critics	
done	https://codeforces.com/problemset/problem/1873/C					Target Practice	
done	https://codeforces.com/problemset/problem/1877/A					Two Groups	
done	https://codeforces.com/problemset/problem/1878/A					Bad Guys	
done	https://codeforces.com/problemset/problem/1881/A					Don't Try to Count	
done	https://codeforces.com/problemset/problem/1890/A					Overlapping Segments	
done	https://codeforces.com/problemset/problem/1896/A					Yet Another Stick Problem	
done	https://codeforces.com/problemset/problem/1726/A					Mainak and Array	
done	https://codeforces.com/problemset/problem/1794/B					Not Dividing	
done	https://codeforces.com/problemset/problem/1807/D					Odd Queries	
done	https://codeforces.com/problemset/problem/1828/B					Permutation Swap	
done	https://codeforces.com/problemset/problem/1837/B					Comparison String	
done	https://codeforces.com/problemset/problem/1850/D					Optimal Partition	
done	https://codeforces.com/problemset/problem/1855/B					Longest Divisors Interval	
done	https://codeforces.com/problemset/problem/1869/A					Two Vessels	
done	https://codeforces.com/problemset/problem/1875/A					Deque Merge	
done	https://codeforces.com/problemset/problem/1878/C					Choose the Different Ones!	
done	https://codeforces.com/problemset/problem/1883/B					Missing Bigram	
done	https://codeforces.com/problemset/problem/1904/A					Collecting Coins	
done	https://codeforces.com/problemset/problem/1374/B					Multiply by 2, divide by 6	
done	https://codeforces.com/problemset/problem/1373/B					01 Game	
done	https://codeforces.com/problemset/problem/1380/A					Three Indices	
done	https://codeforces.com/problemset/problem/1440/B					Median Segments	
done	https://codeforces.com/problemset/problem/1471/A					Strange Partition	
done	https://codeforces.com/problemset/problem/1475/A					Odd Divisor	
done	https://codeforces.com/problemset/problem/1537/B					Bad Boy	
done	https://codeforces.com/problemset/problem/1543/A					Exciting Bets	
done	https://codeforces.com/problemset/problem/1559/A					Marin and Anti-coprime Permutation	
done	https://codeforces.com/problemset/problem/1582/B					Wonderful Coloring - 1	
	https://codeforces.com/problemset/problem/1593/B					Make it Divisible by 25	
	https://codeforces.com/problemset/problem/1606/A					AB Balance	
	https://codeforces.com/problemset/problem/1607/B					Odd Grasshopper	
done	https://codeforces.com/problemset/problem/1447/B					Greedy Timinator	
	https://codeforces.com/problemset/problem/1438/B					Valerii Against Everyone	
	https://codeforces.com/problemset/problem/1474/B					Different Divisors	
	https://codeforces.com/problemset/problem/1485/A					Add and Divide	
	https://codeforces.com/problemset/problem/1506/C					Double-ended Strings	
	https://codeforces.com/problemset/problem/1567/B					Mismatch	
	https://codeforces.com/problemset/problem/1614/B					Divan and a New Project	
	https://codeforces.com/problemset/problem/1620/B					Triangles on a Rectangle	
	https://codeforces.com/problemset/problem/1632/B					Golden Age	
	https://codeforces.com/problemset/problem/1659/A					Marathon	
	https://codeforces.com/problemset/problem/1690/D					Black and White Stripe	
	https://codeforces.com/problemset/problem/1691/B					Password	
	https://codeforces.com/problemset/problem/1704/B					Luke is a Foodie	
	https://codeforces.com/problemset/problem/1715/B					Beautiful Array	
	https://codeforces.com/problemset/problem/1725/B					Football	
	https://codeforces.com/problemset/problem/1744/C					Save the Magazines	
	https://codeforces.com/problemset/problem/1765/M					Minimum LCM	
	https://codeforces.com/problemset/problem/1840/C					Bricks and Bags	
	https://codeforces.com/problemset/problem/1849/B					Paints and Queries	
	https://codeforces.com/problemset/problem/1876/A					Bicycle Chain	
	https://codeforces.com/problemset/problem/1883/C					Everyone is a Winner!	
	https://codeforces.com/problemset/problem/1913/B					Following the String
"""

import re

lines = [line.strip() for line in raw_text.strip().split('\n') if line.strip()]

problems = []
for i, line in enumerate(lines):
    # Match pattern: optional "done", then URL, then Title (which can have spaces)
    # The URL always starts with https
    match = re.search(r'(https://[^\s]+)\s+(.+)$', line)
    if match:
        url = match.group(1).strip()
        title = match.group(2).strip()
        problems.append({
            'id': i + 1,
            'title': title,
            'difficulty': 'Medium', # default
            'topic': 'Basic Programming',
            'codeforcesUrl': url
        })

# Now let's generate the TS string for the replacement
problems_ts = "    problems: [\n"
for p in problems:
    escaped_title = p['title'].replace("'", "\\'")
    problems_ts += f"      {{ id: {p['id']}, title: '{escaped_title}', difficulty: '{p['difficulty']}', topic: '{p['topic']}', codeforcesUrl: '{p['codeforcesUrl']}' }},\n"
problems_ts += "    ]"

sheet_ts = f"""  {{
    id: 'harsh-bhaiya-cp',
    title: 'Harsh Bhaiya CP',
    subtitle: 'Basic Programming Sheet for Codeforces.',
    difficulty: 'Intermediate',
    difficultyColor: 'text-orange-400',
    totalProblems: {len(problems)},
    tags: ['Competitive Programming', 'Codeforces'],
    description: 'A curated set of basic programming problems from Codeforces to nurture your CP skills.',
    topCompanies: ['Codeforces'],
    bannerGradient: 'from-blue-500/20 to-purple-500/20',
    accentColor: 'text-blue-400',
    icon: '🚀',
{problems_ts}
  }},"""

import sys

file_path = '/Users/mac7/LMS/Mirai_LMS/apps/student/src/data/dsaSheets.ts'
with open(file_path, 'r') as f:
    content = f.read()

# Replace neetcode 150 block
import re
new_content = re.sub(
    r"\{\s*id:\s*'neetcode150'.*?problems:\s*\[\]\s*//[^\n]*\n\s*\},",
    sheet_ts,
    content,
    flags=re.DOTALL
)

with open(file_path, 'w') as f:
    f.write(new_content)

print(f"Added {len(problems)} problems.")
