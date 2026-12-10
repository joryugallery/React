# imgs — 새 사진 폴더

앱은 `data/birds.csv`의 **사진** 열에 적힌 경로에서 사진을 읽습니다. 파일이 없으면 카드에 새 모양 아이콘과 경로가 대신 표시됩니다.

## 사진을 한 번에 받기

프로젝트 폴더(`index.html`이 있는 곳)에서 터미널을 열고:

```bash
node tools/fetch-images.mjs
```

- 위키미디어 공용에서 종마다 사진 1장(가로 1200px)을 받아 아래 파일 이름으로 저장합니다.
- 저작자·라이선스는 `imgs/credits.csv`에 기록되고, `data/birds.csv`의 빈 `사진출처`·`출처링크` 칸도 채워집니다. 앱 상세 화면에 출처가 표시되니 지우지 마세요(CC BY-SA 등은 출처 표기가 사용 조건입니다).
- 이미 있는 파일은 건너뜁니다. 다시 받으려면 `--force`, 받기 전에 확인만 하려면 `--dry`.
- Node 18 이상이 필요합니다(`node -v`).

직접 고른 사진을 쓰려면 아래 이름 그대로 이 폴더에 넣으면 됩니다. 다른 이름을 쓰려면 시트(또는 CSV)의 `사진` 열도 같이 고치세요.

## 종별 파일 이름

| id | 이름 | 파일 | 출처 |
|---|---|---|---|
| 1 | 참새 | `imgs/Tree_Sparrow.jpg` | 자동 검색 |
| 2 | 까치 | `imgs/Magpie.webp` | 자동 검색 |
| 3 | 큰부리까마귀 | `imgs/Large_billed_Crow.jpg` | 지정됨 |
| 4 | 직박구리 | `imgs/Bulbul.webp` | 자동 검색 |
| 5 | 붉은머리오목눈이 | `imgs/Parrotbill.jpg` | 자동 검색 |
| 6 | 박새 | `imgs/Japanese_Tit.jpg` | 지정됨 |
| 7 | 곤줄박이 | `imgs/Varied_Tit.jpg` | 지정됨 |
| 8 | 쇠박새 | `imgs/Marsh_Tit.jpg` | 지정됨 |
| 9 | 진박새 | `imgs/Coal_Tit.jpg` | 지정됨 |
| 10 | 오목눈이 | `imgs/Long_tailed_Tit.jpg` | 지정됨 |
| 11 | 동고비 | `imgs/Eurasian_Nuthatch.jpg` | 지정됨 |
| 12 | 오색딱따구리 | `imgs/Great_Spotted_Woodpecker.jpg` | 지정됨 |
| 13 | 쇠딱따구리 | `imgs/Japanese_Pygmy_Woodpecker.jpg` | 지정됨 |
| 14 | 청딱따구리 | `imgs/Grey_headed_Woodpecker.jpg` | 지정됨 |
| 15 | 까막딱따구리 | `imgs/Black_Woodpecker.jpg` | 지정됨 |
| 16 | 물총새 | `imgs/Kingfisher.webp` | 자동 검색 |
| 17 | 원앙 | `imgs/Mandarin_Duck.jpg` | 자동 검색 |
| 18 | 황조롱이 | `imgs/Kestrel1.png` | 자동 검색 |
| 19 | 수리부엉이 | `imgs/Eurasian_Eagle_owl.jpg` | 지정됨 |
| 20 | 멧비둘기 | `imgs/Oriental_Turtle_Dove.jpg` | 지정됨 |
| 21 | 꿩 | `imgs/Ring_necked_Pheasant.jpg` | 지정됨 |
| 22 | 딱새 | `imgs/Daurian_Redstart.jpg` | 지정됨 |
| 23 | 노랑턱멧새 | `imgs/Yellow_throated_Bunting.jpg` | 지정됨 |
| 24 | 어치 | `imgs/Eurasian_Jay.jpg` | 지정됨 |
| 25 | 물까치 | `imgs/Azure_winged_Magpie.jpg` | 지정됨 |
| 26 | 굴뚝새 | `imgs/Eurasian_Wren.jpg` | 지정됨 |
| 27 | 왜가리 | `imgs/Grey_Heron.jpg` | 지정됨 |
| 28 | 중대백로 | `imgs/Eastern_Great_Egret.jpg` | 지정됨 |
| 29 | 흰뺨검둥오리 | `imgs/Eastern_Spot_billed_Duck.jpg` | 지정됨 |
| 30 | 참매 | `imgs/Northern_Goshawk.jpg` | 지정됨 |
| 31 | 검은머리물떼새 | `imgs/Eurasian_Oystercatcher.jpg` | 지정됨 |
| 32 | 흰물떼새 | `imgs/Kentish_Plover.jpg` | 지정됨 |
| 33 | 제비 | `imgs/Swallow.webp` | 자동 검색 |
| 34 | 뻐꾸기 | `imgs/Common_Cuckoo.jpg` | 지정됨 |
| 35 | 두견이 | `imgs/Lesser_Cuckoo.jpg` | 지정됨 |
| 36 | 꾀꼬리 | `imgs/Black_naped_Oriole.jpg` | 지정됨 |
| 37 | 파랑새 | `imgs/Oriental_Dollarbird.jpg` | 지정됨 |
| 38 | 후투티 | `imgs/Eurasian_Hoopoe.jpg` | 지정됨 |
| 39 | 호랑지빠귀 | `imgs/White_s_Thrush.jpg` | 지정됨 |
| 40 | 소쩍새 | `imgs/Oriental_Scops_Owl.jpg` | 지정됨 |
| 41 | 솔부엉이 | `imgs/Boobook.jpg` | 자동 검색 |
| 42 | 팔색조 | `imgs/Fairy_Pitta.jpg` | 지정됨 |
| 43 | 개개비 | `imgs/Oriental_Reed_Warbler.jpg` | 지정됨 |
| 44 | 흰눈썹황금새 | `imgs/Yellow_rumped_Flycatcher.jpg` | 지정됨 |
| 45 | 붉은배새매 | `imgs/Chinese_Sparrowhawk.jpg` | 지정됨 |
| 46 | 저어새 | `imgs/Black_faced_Spoonbill.jpg` | 지정됨 |
| 47 | 쇠제비갈매기 | `imgs/Little_Tern.jpg` | 지정됨 |
| 48 | 두루미 | `imgs/Red_crowned_Crane.jpg` | 지정됨 |
| 49 | 재두루미 | `imgs/White_naped_Crane.jpg` | 지정됨 |
| 50 | 흑두루미 | `imgs/Hooded_Crane.webp` | 자동 검색 |
| 51 | 독수리 | `imgs/Cinereous_Vulture.jpg` | 지정됨 |
| 52 | 흰꼬리수리 | `imgs/White_tailed_Eagle.jpg` | 지정됨 |
| 53 | 검독수리 | `imgs/Golden_Eagle.jpg` | 지정됨 |
| 54 | 큰고니 | `imgs/Whooper_Swan.jpg` | 지정됨 |
| 55 | 큰기러기 | `imgs/Taiga_Bean_Goose.jpg` | 지정됨 |
| 56 | 쇠기러기 | `imgs/Greater_White_fronted_Goose.jpg` | 지정됨 |
| 57 | 청둥오리 | `imgs/Mallard.jpg` | 지정됨 |
| 58 | 가창오리 | `imgs/Baikal_Teal.jpg` | 지정됨 |
| 59 | 노랑부리저어새 | `imgs/Eurasian_Spoonbill.jpg` | 지정됨 |
| 60 | 되새 | `imgs/Brambling.jpg` | 지정됨 |
| 61 | 홍여새 | `imgs/Japanese_Waxwing.jpg` | 지정됨 |
| 62 | 민물도요 | `imgs/Dunlin.jpg` | 지정됨 |
| 63 | 알락꼬리마도요 | `imgs/Far_Eastern_Curlew.jpg` | 지정됨 |
| 64 | 넓적부리도요 | `imgs/Spoon_billed_Sandpiper.jpg` | 지정됨 |
| 65 | 붉은어깨도요 | `imgs/Great_Knot.jpg` | 지정됨 |
| 66 | 큰뒷부리도요 | `imgs/Bar_tailed_Godwit.jpg` | 지정됨 |
| 67 | 황새 | `imgs/Oriental_Stork.jpg` | 지정됨 |
| 68 | 따오기 | `imgs/Crested_Ibis.jpg` | 지정됨 |
| 69 | 크낙새 | `imgs/White_bellied_Woodpecker.jpg` | 지정됨 |
| 70 | 뿔쇠오리 | `imgs/Japanese_Murrelet.jpg` | 지정됨 |
