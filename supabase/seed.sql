-- MK Store — initial catalog & content. Prices are starting values; edit them from the admin dashboard.
do $$
declare
  base text := 'https://searqvbkkjgwqelazwfn.supabase.co/storage/v1/object/public/media/seed/';
  c_coffee uuid; c_nuts uuid; c_honey uuid; c_candy uuid; c_gift uuid;
  p uuid;
  std int[] := array[100,200,300,400,500,1000];
  g int; i int;
begin
  insert into categories(slug,name,description,image_url,sort_order) values
   ('coffee','القهوة','بن فرنساوي طازة متحمّص بعناية، وريحته تملا البيت','',1) returning id into c_coffee;
  update categories set image_url = base||'french-coffee.webp' where id = c_coffee;
  insert into categories(slug,name,description,image_url,sort_order) values
   ('nuts','المكسرات','مكسرات فاخرة متحمّصة طازة كل يوم', base||'mixed-nuts.webp',2) returning id into c_nuts;
  insert into categories(slug,name,description,image_url,sort_order) values
   ('honey','العسل','عسل طبيعي ١٠٠٪ ومخلوط بأحلى المكسرات', base||'honey-nuts.webp',3) returning id into c_honey;
  insert into categories(slug,name,description,image_url,sort_order) values
   ('candy','الحلويات','حاجات حلوة صغيرة.. وفرحة كبيرة', base||'candy.webp',4) returning id into c_candy;
  insert into categories(slug,name,description,image_url,sort_order) values
   ('gift-boxes','بوكسات الهدايا','بوكسات جاهزة للهدايا والمناسبات', base||'gift-box.webp',5) returning id into c_gift;

  -- French coffee (available, by weight)
  insert into products(category_id,slug,name,short_description,description,product_type,price_per_100g,allow_custom_weight,status,is_featured,is_best_seller,sort_order,badge)
  values (c_coffee,'french-coffee','قهوة فرنساوي','أحسن فنجان بن فرنساوي ممكن تدوقه في حياتك',
   E'بن فرنساوي مختار بعناية ومتحمّص طازة، طعمه ناعم وريحته غنية.\nبيتطحن ويتعبّى في أكياس محكمة علشان يفضل محافظ على طزاجته.\nجرّبه وإنت تحكم!',
   'weight',90,true,'available',true,true,1,'الأكثر طلباً') returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'french-coffee.webp','قهوة فرنساوي MK');
  i := 0; foreach g in array std loop i := i+1; insert into product_weight_options(product_id,grams,sort_order) values (p,g,i); end loop;

  -- Turkish coffee (coming soon)
  insert into products(category_id,slug,name,short_description,description,product_type,price_per_100g,status,is_featured,sort_order,badge)
  values (c_coffee,'turkish-coffee','قهوة تركي','قريباً.. البن التركي من MK',
   'بن تركي محوّج على أصوله، بنحضّرهولكم بنفس جودة MK. استنونا قريباً!',
   'weight',85,'coming_soon',true,2,'قريباً') returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'turkish-coffee.webp','قهوة تركي MK - قريباً');
  i := 0; foreach g in array std loop i := i+1; insert into product_weight_options(product_id,grams,sort_order) values (p,g,i); end loop;

  -- Mixed nuts
  insert into products(category_id,slug,name,short_description,description,product_type,price_per_100g,allow_custom_weight,is_featured,is_best_seller,sort_order)
  values (c_nuts,'mixed-nuts','مكسرات مشكلة فاخرة','لوز، كاجو، بندق وفستق.. في كوباية واحدة',
   E'تشكيلة مكسرات فاخرة متحمّصة طازة: لوز، كاجو، بندق وفستق.\nمناسبة للضيافة وللتسالي ولكل المناسبات.',
   'weight',80,true,true,true,1) returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'mixed-nuts.webp','مكسرات مشكلة MK');
  i := 0; foreach g in array std loop i := i+1; insert into product_weight_options(product_id,grams,sort_order) values (p,g,i); end loop;

  -- Roasted almonds
  insert into products(category_id,slug,name,short_description,description,product_type,price_per_100g,allow_custom_weight,is_best_seller,sort_order)
  values (c_nuts,'roasted-almonds','لوز محمّص','لوز كبير الحجم متحمّص على مهله',
   'لوز مختار كبير الحجم، متحمّص طازة بطعم مقرمش وغني. صحي ولذيذ.',
   'weight',70,true,true,2) returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'almonds.webp','لوز محمص MK');
  i := 0; foreach g in array std loop i := i+1; insert into product_weight_options(product_id,grams,sort_order) values (p,g,i); end loop;

  -- Chocolate peanuts
  insert into products(category_id,slug,name,short_description,description,product_type,price_per_100g,is_featured,sort_order)
  values (c_candy,'chocolate-peanuts','سوداني بالشوكولاتة','سوداني محمّص متغطّي بطبقة شوكولاتة باللبن',
   'سوداني محمّص مقرمش متغطّي بشوكولاتة باللبن ناعمة.. حلو مع القهوة وهدية لطيفة لأي حد.',
   'weight',75,true,1) returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'choco-almonds.webp','سوداني بالشوكولاتة MK');
  i := 0; foreach g in array array[100,200,250,500,1000] loop i := i+1; insert into product_weight_options(product_id,grams,sort_order) values (p,g,i); end loop;

  -- Candy mix
  insert into products(category_id,slug,name,short_description,description,product_type,price_per_100g,is_best_seller,sort_order)
  values (c_candy,'jelly-candy-mix','جيلي مشكل','حاجات حلوة صغيرة.. فرحة كبيرة',
   'تشكيلة جيلي بألوان وطعوم مختلفة، مناسبة لكل الأعمار ولكل المناسبات.',
   'weight',40,true,2) returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'candy.webp','حلويات MK Candy');
  i := 0; foreach g in array std loop i := i+1; insert into product_weight_options(product_id,grams,sort_order) values (p,g,i); end loop;

  -- Honey with nuts (fixed jar)
  insert into products(category_id,slug,name,short_description,description,product_type,fixed_price,is_featured,is_best_seller,sort_order)
  values (c_honey,'honey-with-nuts','عسل بالمكسرات - برطمان','عسل طبيعي ١٠٠٪ مع عين جمل ومكسرات فاخرة',
   E'عسل نحل طبيعي ١٠٠٪ مع عين جمل ومكسرات مختارة، في برطمان زجاج محكم.\nفطار صحي ومغذي وهدية مميزة.',
   'fixed',350,true,true,1) returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'honey-nuts.webp','عسل بالمكسرات MK');

  -- Gift box (fixed)
  insert into products(category_id,slug,name,short_description,description,product_type,fixed_price,is_featured,sort_order,badge)
  values (c_gift,'mk-gift-box','بوكس هدايا MK','مكسرات مشكلة + سوداني بالشوكولاتة + لوز محمّص',
   E'بوكس هدايا أنيق فيه تشكيلة من أحلى منتجات MK: مكسرات مشكلة، سوداني بالشوكولاتة ولوز محمّص.\nمناسب للهدايا والمناسبات والأعياد.',
   'fixed',650,true,1,'هدية مميزة') returning id into p;
  insert into product_images(product_id,url,alt) values (p, base||'gift-box.webp','بوكس هدايا MK');

  -- Site settings
  insert into site_settings(key,value) values
  ('brand', jsonb_build_object('name','MK','tagline','Coffee & Nuts','logo_url', base||'logo.png')),
  ('announcement', jsonb_build_object('is_visible', true, 'text','توصيل لكل محافظات مصر • الدفع عند الاستلام')),
  ('hero', jsonb_build_object(
     'eyebrow','MK · Coffee & Nuts',
     'title','طعم أصيل.. بجودة تستاهلك',
     'subtitle','قهوة فرنساوي متحمّصة طازة، مكسرات فاخرة، عسل طبيعي وحلويات تفرّح القلب. كله بيوصلك لحد باب البيت.',
     'cta_text','اطلب دلوقتي','cta_link','/products',
     'secondary_cta_text','بوكسات الهدايا','secondary_cta_link','/category/gift-boxes',
     'image_url', base||'mixed-nuts.webp')),
  ('about', jsonb_build_object(
     'title','حكاية MK',
     'body', E'MK بدأت من حب بسيط لفنجان القهوة الحلو وطبق المكسرات الطازة اللي بيجمّع الناس.\nمن موط في قلب الوادي الجديد، بنختار منتجاتنا بإيدينا ونحمّصها طازة، ونعبّيها بعناية علشان توصلك بنفس الجودة اللي بنحبها لبيوتنا.\nهدفنا إن كل طلب من MK يبقى تجربة تفرّحك وتستاهل ترجعلنا تاني.',
     'image_url', base||'honey-nuts.webp')),
  ('why', jsonb_build_object('items', jsonb_build_array(
     jsonb_build_object('icon','leaf','title','طازة كل يوم','text','بنحمّص على طلبيات صغيرة علشان توصلك طازة.'),
     jsonb_build_object('icon','award','title','جودة مختارة','text','بنختار كل منتج بعناية من أحسن المصادر.'),
     jsonb_build_object('icon','truck','title','توصيل لكل مصر','text','بنوصّل لكل المحافظات والدفع عند الاستلام.'),
     jsonb_build_object('icon','gift','title','تغليف هدايا أنيق','text','بوكسات جاهزة تنفع لكل المناسبات.')))),
  ('contact', jsonb_build_object('phone','+201080736878','whatsapp','+201276988206','address','موط، الوادي الجديد، مصر','hours','يومياً من ١٠ الصبح لـ ١٠ بالليل')),
  ('social', jsonb_build_object('facebook','https://www.facebook.com/share/1Dm1QkU8N4/?mibextid=wwXIfr','instagram','')),
  ('footer', jsonb_build_object('about_text','MK — قهوة ومكسرات وعسل وحلويات فاخرة من قلب الوادي الجديد لكل بيت في مصر.','copyright','© MK Coffee & Nuts. كل الحقوق محفوظة.')),
  ('delivery', jsonb_build_object('default_fee', 70, 'note','الدفع كاش عند الاستلام. التوصيل خلال ٢-٥ أيام عمل.'));

  insert into homepage_sections(key,title,subtitle,sort_order) values
  ('hero',null,null,1),
  ('categories','تسوّق حسب القسم','اختار اللي على مزاجك',2),
  ('featured','منتجات مختارة','اخترناها مخصوص علشانك',3),
  ('banners',null,null,4),
  ('best_sellers','الأكثر مبيعاً','المنتجات اللي عملاءنا بيحبوها',5),
  ('gift_boxes','بوكسات الهدايا','هدية تفرّح أي حد بتحبه',6),
  ('about',null,null,7),
  ('why','ليه MK؟','حاجات بنهتم بيها في كل طلب',8),
  ('reviews','آراء عملائنا','كلامكم بيفرّحنا',9),
  ('social','تابعونا','خليك قريب من جديد MK وعروضه',10);

  insert into banners(title,subtitle,image_url,link_url,button_text,sort_order) values
  ('قريباً: القهوة التركي من MK','بن تركي محوّج على أصوله.. استنونا', base||'turkish-coffee.webp','/category/coffee','اعرف أكتر',1),
  ('هدية تفرّح اللي بتحبهم','بوكسات هدايا جاهزة لكل المناسبات', base||'gift-box.webp','/category/gift-boxes','اختار هديتك',2);

  insert into delivery_zones(governorate,fee,sort_order) values
  ('الوادي الجديد',30,1),('القاهرة',70,2),('الجيزة',70,3),('الإسكندرية',75,4),('القليوبية',70,5),
  ('الشرقية',75,6),('الدقهلية',75,7),('الغربية',75,8),('المنوفية',75,9),('البحيرة',75,10),
  ('كفر الشيخ',75,11),('دمياط',75,12),('بورسعيد',75,13),('الإسماعيلية',75,14),('السويس',75,15),
  ('الفيوم',70,16),('بني سويف',70,17),('المنيا',65,18),('أسيوط',55,19),('سوهاج',60,20),
  ('قنا',60,21),('الأقصر',65,22),('أسوان',70,23),('البحر الأحمر',85,24),('مطروح',90,25),
  ('شمال سيناء',95,26),('جنوب سيناء',95,27);
end $$;
