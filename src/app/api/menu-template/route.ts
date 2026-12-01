const CSV = `name,category,price,description,tags,station,photo
Charred halloumi,Small plates,8.50,"Pomegranate, mint, toasted sesame",Veg,Grill,
Lamb kofta skewers,Small plates,9.00,"Smoked yoghurt, pickled onion",Spicy,Grill,
Mint lemonade,Drinks,4.50,"Fresh mint, lemon, soda",Vegan,Bar,
`;
export function GET() {
  return new Response(CSV, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="tabletap-menu-template.csv"' } });
}
