// Maharashtra districts in Marathi and English (old names too), so that a spoken "वाशिम" also finds a case typed as "Washim".
const NAMES = [
  'अहिल्यानगर ahilyanagar ahmednagar अहमदनगर',
  'अकोला akola',
  'अमरावती amravati',
  'छत्रपती संभाजीनगर chhatrapati sambhajinagar aurangabad औरंगाबाद',
  'बीड beed bid',
  'भंडारा bhandara',
  'बुलढाणा buldhana buldana बुलडाणा',
  'चंद्रपूर chandrapur',
  'धुळे dhule',
  'गडचिरोली gadchiroli',
  'गोंदिया gondia gondiya',
  'हिंगोली hingoli',
  'जळगाव jalgaon',
  'जालना jalna',
  'कोल्हापूर kolhapur',
  'लातूर latur',
  'मुंबई mumbai',
  'नागपूर nagpur',
  'नांदेड nanded',
  'नंदुरबार nandurbar',
  'नाशिक nashik nasik',
  'धाराशिव dharashiv osmanabad उस्मानाबाद',
  'पालघर palghar',
  'परभणी parbhani',
  'पुणे pune',
  'रायगड raigad',
  'रत्नागिरी ratnagiri',
  'सांगली sangli',
  'सातारा satara',
  'सिंधुदुर्ग sindhudurg',
  'सोलापूर solapur',
  'ठाणे thane',
  'वर्धा wardha',
  'वाशिम washim',
  'यवतमाळ yavatmal',
];
/** Every spelling of the districts named in the text. */
export function districtNames(text: string): string[] {
  const words = text.normalize('NFC').toLowerCase().split(/[\s,.()—-]+/).filter(Boolean);
  return NAMES.filter(n => n.split(' ').some(x => words.includes(x)));
}
