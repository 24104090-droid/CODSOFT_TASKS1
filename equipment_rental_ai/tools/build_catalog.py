"""Generates data/equipment.json (sample catalogue). Run: python tools/build_catalog.py"""
import json
from pathlib import Path

KEYS = {
    "laptop": ["CPU", "RAM", "Storage", "Display"],
    "smartphone": ["Chipset", "RAM / Storage", "Camera", "Battery"],
    "headphones": ["Type", "Battery", "Noise cancelling", "Connectivity"],
    "camera": ["Sensor", "Resolution", "Video", "Lens"],
    "gaming": ["Type", "Storage", "Resolution", "Controllers"],
    "projector": ["Brightness", "Resolution", "Connectivity", "Throw / Size"],
    "audio": ["Type", "Output", "Connectivity", "Battery"],
}
# (category, brand, name, price/day INR, stock, rating, tags, spec values)
D = [
 ("laptop","Dell","Dell XPS 15",1800,3,4.7,["coding","editing","office","travel"],["Intel Core i7-13700H","16 GB","512 GB SSD",'15.6" OLED']),
 ("laptop","Apple","MacBook Pro 14 M3",2500,2,4.9,["coding","editing","video","travel"],["Apple M3 Pro","18 GB","512 GB SSD",'14.2" Liquid Retina XDR']),
 ("laptop","Apple","MacBook Air M2",1500,3,4.8,["coding","student","travel","office"],["Apple M2","8 GB","256 GB SSD",'13.6" Liquid Retina']),
 ("laptop","Lenovo","Lenovo ThinkPad E14",900,4,4.4,["coding","office","student"],["Intel Core i5-1335U","16 GB","512 GB SSD",'14" FHD']),
 ("laptop","HP","HP Pavilion 15",700,5,4.2,["office","student","presentation"],["Intel Core i5-1235U","8 GB","512 GB SSD",'15.6" FHD']),
 ("laptop","ASUS","ASUS ROG Strix G16",2200,2,4.6,["gaming","editing","coding"],["Intel Core i9-13980HX","16 GB","1 TB SSD",'16" 165Hz, RTX 4060']),
 ("laptop","Acer","Acer Aspire 5",500,6,4.0,["student","office"],["AMD Ryzen 5 5500U","8 GB","512 GB SSD",'15.6" FHD']),
 ("smartphone","Apple","iPhone 15 Pro",1200,3,4.8,["photography","video","vlog","travel"],["A17 Pro","8 GB / 256 GB","48 MP main","3274 mAh"]),
 ("smartphone","Samsung","Samsung Galaxy S24 Ultra",1300,3,4.8,["photography","video","vlog","travel"],["Snapdragon 8 Gen 3","12 GB / 256 GB","200 MP main","5000 mAh"]),
 ("smartphone","Google","Google Pixel 8",900,3,4.5,["photography","travel"],["Tensor G3","8 GB / 128 GB","50 MP main","4575 mAh"]),
 ("smartphone","OnePlus","OnePlus 12",800,4,4.5,["gaming","travel","video"],["Snapdragon 8 Gen 3","12 GB / 256 GB","50 MP triple","5400 mAh"]),
 ("smartphone","Xiaomi","Redmi Note 13 Pro",400,6,4.2,["student","travel","office"],["Snapdragon 7s Gen 2","8 GB / 256 GB","200 MP main","5100 mAh"]),
 ("headphones","Sony","Sony WH-1000XM5",400,4,4.8,["travel","music","calls","office"],["Over-ear","30 h","Active noise cancelling","Bluetooth 5.2"]),
 ("headphones","Bose","Bose QuietComfort 45",400,3,4.6,["travel","music","calls"],["Over-ear","24 h","Active noise cancelling","Bluetooth 5.1"]),
 ("headphones","Apple","Apple AirPods Max",500,2,4.6,["music","calls","travel"],["Over-ear","20 h","Active noise cancelling","Bluetooth 5.0"]),
 ("headphones","JBL","JBL Tune 760NC",200,5,4.2,["music","student","travel"],["Over-ear","50 h","Active noise cancelling","Bluetooth 5.0"]),
 ("headphones","boAt","boAt Rockerz 450",100,8,4.0,["music","gaming","student"],["Over-ear","15 h","No","Bluetooth 5.0"]),
 ("camera","Canon","Canon EOS 1500D",1000,3,4.1,["photography","student"],["APS-C CMOS (DSLR)","24.1 MP","1080p / 30 fps","18-55 mm kit"]),
 ("camera","Canon","Canon EOS 200D II",1500,2,4.4,["photography","vlog","video"],["APS-C CMOS (DSLR)","24.1 MP","4K / 24 fps","18-55 mm kit"]),
 ("camera","Canon","Canon EOS R6",3000,2,4.9,["photography","video","events"],["Full-frame CMOS (mirrorless)","20.1 MP","4K / 60 fps","24-105 mm f/4"]),
 ("camera","Canon","Canon PowerShot G7 X Mark III",1200,3,4.5,["vlog","travel","video"],["1-inch CMOS (compact)","20.1 MP","4K / 30 fps","24-100 mm f/1.8-2.8"]),
 ("camera","Sony","Sony Alpha A7 III",2800,2,4.8,["photography","video","events"],["Full-frame CMOS (mirrorless)","24.2 MP","4K / 30 fps","28-70 mm kit"]),
 ("camera","Nikon","Nikon D5600",1400,3,4.3,["photography","travel"],["APS-C CMOS (DSLR)","24.2 MP","1080p / 60 fps","18-55 mm kit"]),
 ("camera","GoPro","GoPro HERO12 Black",800,5,4.6,["travel","video","vlog"],["1/1.9-inch CMOS (action)","27 MP","5.3K / 60 fps","Wide fixed lens"]),
 ("gaming","Sony","Sony PlayStation 5",1200,3,4.8,["gaming","party"],["Home console","825 GB SSD","4K / 120 Hz","2 x DualSense"]),
 ("gaming","Microsoft","Xbox Series X",1100,3,4.7,["gaming","party"],["Home console","1 TB SSD","4K / 120 Hz","2 x Xbox wireless"]),
 ("gaming","Nintendo","Nintendo Switch OLED",700,4,4.6,["gaming","travel","party"],["Hybrid console","64 GB","1080p TV / 720p handheld","2 x Joy-Con"]),
 ("gaming","Meta","Meta Quest 3",1500,2,4.5,["gaming","movie"],["VR headset","128 GB","2064x2208 per eye","2 x Touch Plus"]),
 ("gaming","Valve","Steam Deck OLED",900,3,4.5,["gaming","travel"],["Handheld PC","512 GB","1280x800 HDR OLED","Built-in controls"]),
 ("projector","Epson","Epson EB-X49",1500,3,4.5,["presentation","office"],["3600 lumens","1024x768 XGA","HDMI, USB, WiFi",'Up to 300"']),
 ("projector","BenQ","BenQ MW535",1300,3,4.4,["presentation","student"],["3600 lumens","1280x800 WXGA","HDMI, VGA, USB",'Up to 300"']),
 ("projector","Sony","Sony VPL-EX455",2500,1,4.6,["presentation","events"],["3600 lumens","1024x768 XGA","HDMI, VGA, LAN",'Up to 300"']),
 ("projector","Xiaomi","Xiaomi Smart Projector 2",800,4,4.3,["movie","party","travel"],["500 ANSI lumens","1080p FHD","WiFi, HDMI, Bluetooth",'Up to 120"']),
 ("projector","Portronics","Portronics Beem 440",400,5,3.9,["movie","travel","student"],["200 lumens","1080p supported","HDMI, USB, WiFi",'Up to 100"']),
 ("audio","JBL","JBL PartyBox 110",1200,3,4.5,["party","events","music"],["Party speaker","160 W","Bluetooth, AUX, mic in","12 h"]),
 ("audio","Bose","Bose SoundLink Revolve+ II",500,3,4.5,["music","travel","party"],["Portable speaker","360-degree sound","Bluetooth, AUX","17 h"]),
 ("audio","Sony","Sony SRS-XB43",500,4,4.4,["party","music"],["Portable speaker","Extra Bass","Bluetooth, AUX","24 h"]),
 ("audio","Shure","Shure SM58",300,6,4.8,["events","podcast","music"],["Dynamic microphone","Cardioid","XLR (wired)","N/A"]),
 ("audio","Rode","Rode Wireless GO II",600,4,4.7,["video","vlog","podcast"],["Wireless microphone","Dual channel","2.4 GHz digital","7 h"]),
 ("audio","Blue","Blue Yeti USB Mic",350,5,4.5,["podcast","calls"],["USB microphone","Multi-pattern","USB","N/A"]),
]
PFX = {"laptop":"LAP","smartphone":"PHN","headphones":"HPH","camera":"CAM","gaming":"GAM","projector":"PRJ","audio":"AUD"}
out, n = [], {}
for cat, brand, name, price, stock, rating, tags, vals in D:
    n[cat] = n.get(cat, 0) + 1
    out.append({"id": f"{PFX[cat]}-{n[cat]:03d}", "category": cat, "brand": brand, "name": name,
                "price_per_day": price, "stock": stock, "rating": rating, "tags": tags,
                "specs": dict(zip(KEYS[cat], vals))})
Path(__file__).resolve().parent.parent.joinpath("data", "equipment.json").write_text(
    json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
print(len(out), "items written")
