import axios from 'axios';
import * as cheerio from 'cheerio';

async function testCodeChefHeatmap(username: string) {
  try {
    const res = await axios.get(`https://www.codechef.com/users/${username}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    const $ = cheerio.load(res.data);

    let heatmapDataStr = '';
    
    // Attempt to extract the Heatmap script directly just in case it differs.
    $('script').each((_, el) => {
      const text = $(el).html() || '';
      // Look for the submission activity calendar data
      // sometimes codechef uses Highcharts or another variable.
      if (text.includes('userActivity')) {
        const match = text.match(/var\s+userActivity\s*=\s*(\[.*?\]);/s);
        if (match) {
           heatmapDataStr = match[1];
        } else {
           console.log("Found userActivity but regex failed:", text.substring(text.indexOf('userActivity'), text.indexOf('userActivity') + 100));
        }
      }
      
      // Look for highcharts config if userActivity is missing
      if (text.includes('Highcharts.chart')) {
        // console.log("Found Highcharts chart");
      }
    });

    if (heatmapDataStr) {
       console.log(`Heatmap data length for ${username}: ${JSON.parse(heatmapDataStr).length} entries`);
    } else {
       console.log(`No heatmap data found for ${username}`);
    }

  } catch (error: any) {
    console.error('CodeChef heatmap error:', error.message);
  }
}

testCodeChefHeatmap('harshkoili');
testCodeChefHeatmap('codebysayak');
