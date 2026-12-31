# Đoán Nhanh

Website gồm **Ô Chữ 5** (đoán từ trong 6 lượt), **Tỉ Lệ Vạn Vật** (ước lượng kích thước qua 10 vòng) và **Ở Đâu Đây?** (xem ảnh, ghim vị trí trên bản đồ qua 5 vòng). Chạy hoàn toàn trên trình duyệt, không cần backend.

**Ô Chữ 5** có tối đa hai gợi ý mỗi ván: loại ba chữ không có trong đáp án, rồi tiết lộ một chữ đúng vị trí. Kết quả thắng/thua và chuỗi thắng được lưu trên trình duyệt; ván dùng gợi ý không tăng chuỗi thắng.

Trong **Tỉ Lệ Vạn Vật**, chọn **Vật thể** hoặc **Địa lý**. Kéo mũi tên ở góc hình đỏ để đoán tỉ lệ, kéo thân hình để di chuyển mà không đổi đáp án. Nút **+/−** phóng cả cảnh. Khi chốt, hình đáp án chồng lên hình đoán, camera khớp cả hai và điểm chạy lên. Số đo của mỗi vật được áp đúng chiều của nó (xe đạp theo chiều dài, tháp theo chiều cao); đường chấm xanh cho biết chiều đang đo. Chế độ Địa lý đoán tỉ lệ diện tích quốc gia; kéo hình rộng/cao gấp đôi thì diện tích tăng gấp bốn. Ảnh thật của vật thể chỉ hiện trong hai ô thông tin bên dưới.

Trong **Ở Đâu Đây?**, mỗi vòng được `round(1000 × max(0, 1 − khoảng_cách_km / 10000))` điểm, khoảng cách tính bằng công thức Haversine. Tên địa điểm và nguồn ảnh chỉ hiện sau khi chốt. Trò này cần mạng để tải nền bản đồ OpenStreetMap; hai trò còn lại chạy được khi không có mạng.

Điểm cao nhất và chuỗi đạt mục tiêu (600/1000 ở Tỉ Lệ Vạn Vật, 3000/5000 ở Ở Đâu Đây?) được lưu bằng `localStorage` và hiện ở trang chủ.

## Chạy thử

Trong thư mục dự án, chạy `python3 -m http.server 8000` rồi mở `http://localhost:8000`. Không mở trực tiếp `index.html` bằng `file://` vì trình duyệt sẽ chặn tải dữ liệu.

Chạy kiểm thử (cần Node, không cần `npm install`): `npm test`.

## Cấu trúc

- `src/main.js`: trang chủ và chuyển game.
- `src/games/wordle.js`: nhập từ, kiểm tra từ và chấm màu.
- `src/games/size.js`: chọn cặp vật hoặc quốc gia, kéo hình và tính điểm.
- `src/games/location.js`: chọn ảnh, ghim bản đồ, tính khoảng cách và điểm.
- `src/storage.js`: đọc và lưu thống kê, bỏ qua dữ liệu hỏng.
- `data/`: danh sách từ, vật thể, địa điểm và đường viền quốc gia đã tạo sẵn.
- `vendor/leaflet/`: Leaflet 1.9.4, [giấy phép BSD-2-Clause](vendor/leaflet/LICENSE).
- `test/`: kiểm thử cách tính điểm và dữ liệu.
- `tools/build-countries.mjs`: script Node tạo lại dữ liệu địa lý; không chạy trên web.

## Dữ liệu và nguồn

Danh sách từ trong `data/answers.txt` và `data/allowed.txt` gồm **865 đáp án** và **3.681 từ đoán bổ sung** (4.546 từ riêng biệt). Đáp án là từ tiếng Anh 5 chữ thông dụng, tối đa khoảng B2. Từ đoán bổ sung là các từ có mặt trong cả [dwyl/english-words](https://github.com/dwyl/english-words) ([Unlicense](https://github.com/dwyl/english-words/blob/master/LICENSE.md)) và danh sách `american-english` của [SCOWL](http://wordlist.aspell.net/) (giấy phép cho phép dùng tự do), đã bỏ một số từ tục. Không dùng danh sách đáp án hoặc thương hiệu của game gốc.

Kích thước trong `data/objects.json` là số đo tham khảo gần đúng theo chiều dài, chiều cao hoặc đường kính thường gặp, chỉ phục vụ trò chơi; kích thước thực tế có thể thay đổi theo mẫu vật.

Hình bóng của 37 vật thể lấy từ [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache 2.0); 13 hình còn lại tự vẽ để khớp đúng vật. Script `tools/build-object-icons.mjs` chép đường vẽ SVG vào `data/objects.json`; trang web không tải bộ icon khi chạy. Xem [thông báo MDI](tools/MDI-LICENSE.txt) và [giấy phép Apache 2.0](tools/APACHE-2.0.txt). Tạo lại hình bóng bằng `npm run build:object-icons`.

Đường viền trong `data/countries.json` lấy từ [Natural Earth 1:110m qua world-atlas](https://github.com/topojson/world-atlas#countries-110mjson). [Natural Earth thuộc phạm vi công cộng](https://www.naturalearthdata.com/about/terms-of-use/). Script `tools/build-countries.mjs` chọn 30 quốc gia, chiếu từng nước bằng phép chiếu bảo toàn diện tích, rồi tính `areaKm2` bằng `d3.geoArea × 6371²`; không nhập tay diện tích. Để tạo lại dữ liệu: chạy `npm install` và `npm run build:countries`. Các gói npm chỉ dùng khi tạo dữ liệu, trang web vẫn là HTML/CSS/JS thuần.

## Deploy

Repository công khai: [Afflech/require-brain-web](https://github.com/Afflech/require-brain-web). Mã nguồn ở nhánh `main`. GitHub Pages chưa được bật; khi cần bản demo, bật Pages từ thư mục gốc.

## Ảnh game kích thước

50 ảnh thật đã được lưu trong `assets/objects/` để game chạy cả khi không có mạng. Ảnh được thu nhỏ, chuyển sang WebP và thêm nền cho cùng kích thước khung. Tác giả, giấy phép và trang ảnh gốc:

| Vật | Tác giả | Giấy phép | Ảnh gốc |
|---|---|---|---|
| Hạt gạo | Vadakkan | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Rice_grains.jpg) |
| Hạt đậu xanh | Ivar Leidus | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Mung_beans_%28Vigna_radiata%29.jpg) |
| Hạt cà phê | MarkSweep | Public domain | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Roasted_coffee_beans.jpg) |
| Con kiến | Samantha Henneke from Seagrove, North Carolina, USA | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Red_Ant_-_March_2025.jpg) |
| Con ong mật | Andreas Trepte | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Apis_mellifera_Western_honey_bee.jpg) |
| Con bướm | fesoj | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Fesoj_-_Papilio_machaon_%28by%29.jpg) |
| Đồng xu | Michael Sander | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Kiloware.JPG) |
| Viên bi | Wendy | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Marble_collector_-_Flickr_-_smkybear.jpg) |
| Nút áo | Europeana staff photographer | Public domain | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Reserveknapper_til_Hans%27_uniform.jpg) |
| Cục tẩy | Evan-Amos | Public domain | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Office-pink-erasers.jpg) |
| Chìa khóa | Trougnouf | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Solex_99_30_padlock_with_keys_%28DSCF2659%29.jpg) |
| Quả trứng gà | Garitzko | Public domain | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Brown_chicken_egg.jpg) |
| Thẻ ngân hàng | Lotus Head from Johannesburg, Gauteng, South Africa | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Credit-cards.jpg) |
| Điện thoại | Sage Ross | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Wikipedia_homepage_on_a_large_Android_phone%2C_2015-04-16.jpg) |
| Bút chì | Original uploader was Dmgerman at en.wikipedia | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Pencils_hb.jpg) |
| Bàn tay người lớn | Genusfotografen (Tomas Gunnarsson) / Wikimedia | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Hand%2C_fingers_-_back.jpg) |
| Quyển sách | NYC Wanderer (Kevin Eng) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Gutenberg_Bible%2C_Lenox_Copy%2C_New_York_Public_Library%2C_2009._Pic_01.jpg) |
| Chai nước nhỏ | Amraepowell | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Multi-use_water_bottle.JPG) |
| Quả bóng đá | Rick Dikeman | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Football_in_Bloomington%2C_Indiana%2C_1995.jpg) |
| Thước kẻ | Geof | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Diverse%C2%B7Ma%C3%9Fst%C3%A4be%2C15.365.jpg) |
| Bàn phím máy tính | Marius Iordache | Public domain | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Black_computer_keyboard.jpg) |
| Gối ngủ | Amin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Pillows_on_a_hotel_bed.jpg) |
| Cây đàn guitar | User:Martin Möller Talk | [CC BY-SA 2.0 de](https://creativecommons.org/licenses/by-sa/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:GuitareClassique5.png) |
| Bàn học | John Townsend | CC0 | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Bureau_table_MET_DP108643.jpg) |
| Xe đạp | 齐健 from Peking, People's Republic of China | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Left_side_of_Flying_Pigeon.jpg) |
| Người trưởng thành | Weltenbummler84 | [CC BY-SA 2.0 de](https://creativecommons.org/licenses/by-sa/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Akha_cropped_hires.JPG) |
| Cửa ra vào | Sergey A. Demidov / Sergey A. Demidov | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:20260114_The_Door.jpg) |
| Giường đôi | R-E-AL (talk / contribs / Gallery)  (German Wikipedia) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:2008-04-12_Freilichtmuseum_Detmold_%2811%29.jpg) |
| Ô tô con | Daniel Lu (User:dllu) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:White_Toyota_Corolla_sedan_in_San_Jose_California_dllu.jpg) |
| Xe buýt | SIA321 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:LTZ1328-19-20241030-160332.jpg) |
| Cột đèn đường | Mschel | Public domain | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Street_lamp.jpg) |
| Hồ bơi thi đấu | Vic Brincat from Keswick, Ontario, Canada | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:Backyardpool.jpg) |
| Máy bay chở khách | G B_NZ | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | [Xem ảnh](https://commons.wikimedia.org/wiki/File:United_A320_N405UA_at_BOS_%2833787222465%29.jpg) |
| Sân bóng đá | Victor | [Unsplash License](https://unsplash.com/license) | [Xem ảnh](https://unsplash.com/photos/empty-football-field-in-aerial-photgraphy-raesgfwU7iM) |
| Tháp Eiffel | Calvin Craig | [Unsplash License](https://unsplash.com/license) | [Xem ảnh](https://unsplash.com/photos/0UGBFphLYeE) |
| Đèn pin | KMJ at German Wikipedia | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Flashlight.jpg>) |
| Bàn chải đánh răng | Jonas Bergsten | Public domain | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Toothbrush_20050716_004.jpg>) |
| Cái kéo | Crisco 1492 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Pair_of_scissors_with_black_handle,_2015-06-07.jpg>) |
| Cốc thủy tinh | Derek Jensen (Tysto) | Public domain | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Glass-of-water.jpg>) |
| Thìa ăn | Dodek | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Small_spoon.jpg>) |
| Đồng hồ đeo tay | Cvmontuy | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Fossil_wristwatch_with_white_background.jpg>) |
| Máy ảnh | Packer1028 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:12_MP_digital_camera_-_red.jpg>) |
| Quả bóng rổ | Reisio | Public domain | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Basketball.jpeg>) |
| Va li | Berthold Werner | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Suitcase_BW_2025-08-17_14-54-11.jpg>) |
| Máy tính xách tay | Simon Law from Montréal, QC, Canada | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:A_One_Laptop_per_Child_computer_(1273754008).jpg>) |
| Ghế gỗ | epSos.de | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Wooden_Chair.jpg>) |
| Tủ lạnh | Dinkun Chen | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Panasonic_HOME_REFRIGERATOR_NR-C320WP-N.jpg>) |
| Cây thông | Mick Borroff | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Isolated_pine_tree_on_Witton_Fell_-_geograph.org.uk_-_638627.jpg>) |
| Xe máy | Yanko Malinov | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Side-view_of_the_Horex_VR6_Classic_motorcycle.jpg>) |
| Ô gấp | C.Suthorn | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Umbrella_01.jpg>) |

## Ảnh game vị trí

41 ảnh trong `assets/places/` lấy từ Wikimedia Commons, đã thu nhỏ và chuyển sang WebP. Tọa độ lấy từ Wikipedia (riêng Petra và Kilimanjaro nhập tay). Nền bản đồ © [OpenStreetMap](https://www.openstreetmap.org/copyright).

| Địa điểm | Tác giả | Giấy phép | Ảnh gốc |
|---|---|---|---|
| Tháp Eiffel | Benh LIEU SONG | Public domain | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Tour_Eiffel_Wikimedia_Commons_(cropped).jpg>) |
| Đấu trường La Mã | FeaturedPics | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Colosseo_2020.jpg>) |
| Vương cung thánh đường Sagrada Família | ProtoplasmaKid | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Fachada_de_la_Sagrada_Familia_-_2026_-_a.jpg>) |
| Tháp đồng hồ Big Ben | Christian David | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Elizabeth_Tower_and_the_north_front_of_the_Palace_of_Westminster,_London.jpg>) |
| Lâu đài Neuschwanstein | AuHaidhausen | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Schloss_Neuschwanstein_(45_mm).jpg>) |
| Đền Parthenon | Steve Swayne | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:The_Parthenon_in_Athens.jpg>) |
| Nhà thờ thánh Basil | Tsy1980 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Saint_Basil%27s_Cathedral_in_Moscow.jpg>) |
| Hagia Sophia | Adli Wahid | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Hagia_Sophia_(228968325).jpeg>) |
| Quần thể kim tự tháp Giza | KennyOMG | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Pyramids_of_the_Giza_Necropolis.jpg>) |
| Thành cổ Petra | Azurfrog | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Al_Deir_Petra.JPG>) |
| Tháp Burj Khalifa | imran shahabuddin | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Burj_Khalifa_(worlds_tallest_building)_and_the_Dubai_skyline_(25781049892).jpg>) |
| Đền Taj Mahal | Yann ; edited by Jim Carter | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Taj_Mahal_(Edited).jpeg>) |
| Cung điện Potala | Ondřej Žváček | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Potala.jpg>) |
| Vạn Lý Trường Thành | Severin.stalder | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:The_Great_Wall_of_China_at_Jinshanling-edit.jpg>) |
| Núi Phú Sĩ | Suicasmo | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:View_of_Mount_Fuji_from_%C5%8Cwakudani_20211202.jpg>) |
| Cung Gyeongbokgung | 서울관광 아카이브 | [KOGL Type 1](http://www.kogl.or.kr/info/licenseType1.do) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:%EA%B4%91%ED%99%94%EB%AC%B8_%EC%9B%94%EB%8C%80.jpg>) |
| Đền Angkor Wat | Bjørn Christian Tørrissen | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Angkor_Wat.jpg>) |
| Chùa Wat Arun | Mastertongapollo | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:%E0%B9%80%E0%B8%88%E0%B8%94%E0%B8%B5%E0%B8%A2%E0%B9%8C%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%98%E0%B8%B2%E0%B8%99%E0%B8%97%E0%B8%A3%E0%B8%87%E0%B8%9B%E0%B8%A3%E0%B8%B2%E0%B8%87%E0%B8%84%E0%B9%8C%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%AD%E0%B8%A3%E0%B8%B8%E0%B8%932.jpg>) |
| Marina Bay Sands | Supanut Arunoprayote | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Marina_Bay_Sands_(I).jpg>) |
| Đền Borobudur | Heri nugroho | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Pradaksina.jpg>) |
| Vịnh Hạ Long | Taewangkorea | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Ha_Long_Bay_in_2019.jpg>) |
| Chùa Một Cột | Clay Gilliland | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Hanoi,_Vietnam_(12041825854).jpg>) |
| Hoàng thành Huế | Chainwit. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Hu%E1%BA%BF_(2024)_-_Meridian_Gate_-_Ng%E1%BB%8D_M%C3%B4n_(Ho%C3%A0ng_th%C3%A0nh_Hu%E1%BA%BF)_-_img_02.jpg>) |
| Nhà thờ Đức Bà Sài Gòn | Kevin1243 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Notre_dame_saigon.jpg>) |
| Nhà hát Opera Sydney | Mfield , Matthew Field, http://www.photography.mattfield.com | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Sydney_opera_house_side_view.jpg>) |
| Núi đá Uluru | Ek2030372672 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:ULURU.jpg>) |
| Vịnh Milford Sound | Maros M r a z ( Maros ) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Milford_Sound_(New_Zealand).JPG>) |
| Tượng Nữ thần Tự do | AskALotl | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Front_view_of_Statue_of_Liberty_(cropped).jpg>) |
| Cầu Cổng Vàng | Frank Schulenburg | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Golden_Gate_Bridge_as_seen_from_Battery_East.jpg>) |
| Núi Rushmore | Thomas Wolf , www.foto-tw.de | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Mount_Rushmore_detail_view_(100MP).jpg>) |
| Khúc uốn Horseshoe Bend | Thomas Wolf , www.foto-tw.de | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Grand_Canyon_Horseshoe_Bend.jpg>) |
| Thành cổ Chichén Itzá | Daniel Schwen | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Chichen_Itza_3.jpg>) |
| Thành cổ Machu Picchu | Draceane | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Machu_Picchu,_2023_(012).jpg>) |
| Tượng Chúa Cứu Thế | Arne Müseler | [CC BY-SA 3.0 de](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Christ_the_Redeemer_-_Cristo_Redentor.jpg>) |
| Thác Iguazu | Dongmin03 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Iguazu_Falls_aerial_view_December_25_2026.jpg>) |
| Cánh đồng muối Uyuni | Anouchka Unel | [FAL](http://artlibre.org/licence/lal/en) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Salar_Uyuni_au01.jpg>) |
| Tượng Moai, đảo Phục Sinh | kallerna | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Easter_Island_5.jpg>) |
| Núi Bàn | Danie van der Merwe from Cape Town, South Africa | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Table_Mountain_DanieVDM.jpg>) |
| Thác Victoria | Diego Delso | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Cataratas_Victoria,_Zambia-Zimbabue,_2018-07-27,_DD_04.jpg>) |
| Núi Kilimanjaro | Sergey Pesterev | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Kilimanjaro_from_Amboseli.jpg>) |
| Nhà thờ Hallgrímskirkja | Steinninn | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [Xem ảnh](<https://commons.wikimedia.org/wiki/File:Hallgrimskirkja_mai_2026.jpg>) |
