import json
from pathlib import Path

catalog_path = Path("equipment_rental_ai/data/equipment.json")
existing = json.loads(catalog_path.read_text(encoding="utf-8"))
existing_ids = {x["id"] for x in existing}

new_items = [
    {
        "id": "CAM-008",
        "category": "camera",
        "brand": "DJI",
        "name": "DJI Mini 4 Pro Drone (4K/60fps HDR)",
        "price_per_day": 1900,
        "stock": 3,
        "rating": 4.9,
        "tags": ["drone", "aerial", "travel", "vlog", "wedding", "video", "4k"],
        "specs": {
            "Sensor": "1/1.3-inch CMOS",
            "Video": "4K/60fps HDR and True Vertical",
            "Range": "20 km FHD Video Transmission",
            "Weight": "Under 249g (No DGCA permit required)"
        }
    },
    {
        "id": "CAM-009",
        "category": "camera",
        "brand": "DJI",
        "name": "DJI Mavic 3 Pro Cine Drone (Triple Camera)",
        "price_per_day": 4500,
        "stock": 2,
        "rating": 5.0,
        "tags": ["drone", "cinema", "video", "filming", "wedding", "aerial", "4k", "apple prores"],
        "specs": {
            "Hasselblad Camera": "4/3 CMOS 5.1K Apple ProRes",
            "Tele Cameras": "70mm and 166mm Optical Zoom",
            "Flight Time": "43 Minutes",
            "Storage": "1TB Built-in SSD"
        }
    },
    {
        "id": "CAM-010",
        "category": "camera",
        "brand": "Sony",
        "name": "Sony FX3 Cinema Line Full-Frame Camera",
        "price_per_day": 3800,
        "stock": 2,
        "rating": 4.9,
        "tags": ["cinema", "filming", "wedding", "video", "editing", "4k", "full frame"],
        "specs": {
            "Sensor": "12.1 MP Full-Frame Exmor R CMOS",
            "Video": "4K 120p 10-Bit 4:2:2 All-Intra",
            "Audio": "Top Handle with Dual XLR Inputs",
            "Cooling": "Built-in Active Fan for Uninterrupted Shoot"
        }
    },
    {
        "id": "CAM-011",
        "category": "camera",
        "brand": "Sony",
        "name": "Sony Alpha A7 IV Mirrorless Camera",
        "price_per_day": 2400,
        "stock": 3,
        "rating": 4.8,
        "tags": ["photography", "wedding", "shoot", "video", "portrait", "4k", "full frame", "mirrorless"],
        "specs": {
            "Sensor": "33 MP Full-Frame Exmor R CMOS",
            "Autofocus": "Real-time Eye AF (Human, Animal, Bird)",
            "Video": "4K 60p 10-Bit 4:2:2",
            "Stabilization": "5-Axis In-Body Stabilization"
        }
    },
    {
        "id": "CAM-012",
        "category": "camera",
        "brand": "Canon",
        "name": "Canon EOS R5 Mirrorless Camera (8K RAW)",
        "price_per_day": 3500,
        "stock": 2,
        "rating": 4.9,
        "tags": ["wedding", "filming", "photography", "shoot", "8k", "4k", "full frame"],
        "specs": {
            "Sensor": "45 MP Full-Frame CMOS",
            "Video": "8K RAW Internal and 4K 120p",
            "Burst": "Up to 20 fps Electronic Shutter",
            "Stabilization": "Up to 8 Stops Coordinated IS"
        }
    },
    {
        "id": "CAM-013",
        "category": "camera",
        "brand": "Insta360",
        "name": "Insta360 X4 8K 360-Degree Action Camera",
        "price_per_day": 1100,
        "stock": 4,
        "rating": 4.7,
        "tags": ["action", "travel", "vlog", "sports", "bike", "360", "8k"],
        "specs": {
            "Resolution": "8K 30fps 360-Degree Video",
            "Single Lens Mode": "4K 60fps Ultra-Wide",
            "Waterproof": "10m (33ft) Without Housing",
            "Battery": "2290 mAh Extended Runtime"
        }
    },
    {
        "id": "CAM-014",
        "category": "camera",
        "brand": "DJI",
        "name": "DJI RS 3 Pro 3-Axis Camera Gimbal Stabilizer",
        "price_per_day": 950,
        "stock": 3,
        "rating": 4.8,
        "tags": ["stabilizer", "gimbal", "wedding", "filming", "video", "shoot"],
        "specs": {
            "Payload": "4.5 kg (Supports RED / FX3 / Canon C70)",
            "Arms": "Extended Carbon Fiber Axis Arms",
            "Autolock": "Automated Axis Locks",
            "Focus": "LiDAR Range Finder Support"
        }
    },
    {
        "id": "LAP-008",
        "category": "laptop",
        "brand": "Apple",
        "name": "MacBook Pro 16 M3 Max (64GB RAM, 1TB SSD)",
        "price_per_day": 3600,
        "stock": 2,
        "rating": 5.0,
        "tags": ["coding", "editing", "video", "rendering", "ai", "office"],
        "specs": {
            "CPU": "Apple M3 Max (16-core CPU, 40-core GPU)",
            "RAM": "64 GB Unified Memory",
            "Storage": "1 TB Superfast NVMe SSD",
            "Display": "16.2 inch Liquid Retina XDR (120Hz ProMotion)"
        }
    },
    {
        "id": "LAP-009",
        "category": "laptop",
        "brand": "ASUS",
        "name": "ASUS ROG Zephyrus G16 OLED (RTX 4080)",
        "price_per_day": 2700,
        "stock": 2,
        "rating": 4.8,
        "tags": ["gaming", "coding", "rendering", "editing", "esports", "rtx"],
        "specs": {
            "CPU": "Intel Core Ultra 9 185H",
            "GPU": "NVIDIA GeForce RTX 4080 12GB GDDR6",
            "RAM": "32 GB LPDDR5X",
            "Display": "16 inch 2.5K 240Hz 0.2ms OLED Rog Nebula"
        }
    },
    {
        "id": "LAP-010",
        "category": "laptop",
        "brand": "Lenovo",
        "name": "Lenovo ThinkPad X1 Carbon Gen 11",
        "price_per_day": 1600,
        "stock": 3,
        "rating": 4.7,
        "tags": ["office", "coding", "travel", "business", "student"],
        "specs": {
            "CPU": "Intel Core i7-1365U vPro",
            "RAM": "32 GB LPDDR5",
            "Storage": "1 TB PCIe NVMe SSD",
            "Weight": "1.12 kg Ultra-Light Carbon Fiber"
        }
    },
    {
        "id": "PHN-006",
        "category": "smartphone",
        "brand": "Apple",
        "name": "iPhone 15 Pro Max 256GB (Natural Titanium)",
        "price_per_day": 1400,
        "stock": 3,
        "rating": 4.9,
        "tags": ["travel", "vlog", "camera", "gaming", "4k"],
        "specs": {
            "Chip": "Apple A17 Pro (3nm)",
            "Camera": "48 MP Main + 5x Optical Telephoto",
            "Video": "4K60 ProRes to External SSD via USB-C",
            "Body": "Grade 5 Aerospace Titanium"
        }
    },
    {
        "id": "PHN-007",
        "category": "smartphone",
        "brand": "Apple",
        "name": "Apple iPad Pro 12.9 M2 (Wi-Fi + 5G)",
        "price_per_day": 1300,
        "stock": 3,
        "rating": 4.8,
        "tags": ["editing", "student", "presentation", "travel", "office"],
        "specs": {
            "Chip": "Apple M2 Chip with 8-core CPU",
            "Display": "12.9 inch Liquid Retina XDR Mini-LED",
            "Accessories": "Includes Apple Pencil 2 and Magic Keyboard",
            "Storage": "256 GB SSD"
        }
    },
    {
        "id": "GAM-006",
        "category": "gaming",
        "brand": "Apple",
        "name": "Apple Vision Pro Spatial Computing Headset",
        "price_per_day": 4900,
        "stock": 1,
        "rating": 4.9,
        "tags": ["vr", "spatial", "movie", "presentation", "gaming"],
        "specs": {
            "Displays": "Dual 4K Micro-OLED (23 Million Pixels)",
            "Chips": "Dual M2 and R1 Real-Time Sensor Processing",
            "Tracking": "High-Precision Eye and Hand Tracking",
            "Audio": "Spatial Audio with Dynamic Head Tracking"
        }
    },
    {
        "id": "GAM-007",
        "category": "gaming",
        "brand": "Sony",
        "name": "Sony PlayStation VR2 (PSVR2 Headset and Controllers)",
        "price_per_day": 1200,
        "stock": 3,
        "rating": 4.7,
        "tags": ["gaming", "vr", "esports"],
        "specs": {
            "Display": "4K HDR OLED (2000 x 2040 per eye)",
            "Refresh Rate": "90Hz / 120Hz",
            "Features": "Sense Controller Haptics and Eye Tracking",
            "Compatibility": "Requires PS5 Console"
        }
    },
    {
        "id": "GAM-008",
        "category": "gaming",
        "brand": "ASUS",
        "name": "ASUS ROG Ally Z1 Extreme Handheld Gaming PC",
        "price_per_day": 1100,
        "stock": 3,
        "rating": 4.6,
        "tags": ["gaming", "travel", "portable", "esports"],
        "specs": {
            "Processor": "AMD Ryzen Z1 Extreme (8-core/16-thread)",
            "Display": "7 inch FHD 120Hz 100% sRGB FreeSync Touch",
            "Storage": "512 GB PCIe 4.0 NVMe SSD + MicroSD slot",
            "OS": "Windows 11 Home (Runs all PC Game Launchers)"
        }
    },
    {
        "id": "AUD-007",
        "category": "audio",
        "brand": "Rode",
        "name": "Rode Wireless PRO Dual Wireless Lavalier Mic System",
        "price_per_day": 950,
        "stock": 4,
        "rating": 4.9,
        "tags": ["microphone", "podcast", "vlog", "wedding", "interview", "youtube"],
        "specs": {
            "Type": "Wireless Microphone System",
            "Audio": "32-Bit Float On-Board Recording (Zero Clipping)",
            "Range": "260m (850 ft) Line-of-Sight Transmission",
            "Includes": "2 Transmitters, 1 Receiver, Smart Charging Case"
        }
    },
    {
        "id": "AUD-008",
        "category": "audio",
        "brand": "DJI",
        "name": "DJI Mic 2 Wireless Microphone System (Dual Mic)",
        "price_per_day": 900,
        "stock": 4,
        "rating": 4.8,
        "tags": ["microphone", "vlog", "podcast", "video", "wedding"],
        "specs": {
            "Type": "Wireless Microphone System",
            "Audio": "32-Bit Float Internal Recording and Noise Cancelling",
            "Range": "250m Transmission Range",
            "Battery": "18-Hour Battery with Charging Case"
        }
    },
    {
        "id": "AUD-009",
        "category": "audio",
        "brand": "Shure",
        "name": "Shure SM7B Cardioid Dynamic Vocal Microphone",
        "price_per_day": 850,
        "stock": 3,
        "rating": 4.9,
        "tags": ["microphone", "podcast", "music", "streaming", "studio"],
        "specs": {
            "Type": "Studio Dynamic Microphone",
            "Polar Pattern": "Cardioid Uniform Frequency Response",
            "Shielding": "Advanced Electromagnetic Hum Rejection",
            "Includes": "Heavy-duty Boom Arm and Cloudlifter Preamp"
        }
    },
    {
        "id": "AUD-010",
        "category": "audio",
        "brand": "Godox",
        "name": "Godox SL-60W 5600K Studio Video Continuous Light",
        "price_per_day": 600,
        "stock": 4,
        "rating": 4.6,
        "tags": ["lighting", "studio", "video", "wedding", "vlog", "shoot"],
        "specs": {
            "Type": "Continuous Studio Video Light",
            "Power": "60W High-Powered COB LED (4100 lux at 1m)",
            "Color Temp": "5600K Daylight Balanced (CRI 95+)",
            "Includes": "Light Stand, Softbox Diffuser and Remote"
        }
    },
    {
        "id": "PRJ-006",
        "category": "projector",
        "brand": "BenQ",
        "name": "BenQ TK700STi 4K HDR Short Throw Gaming Projector",
        "price_per_day": 1900,
        "stock": 2,
        "rating": 4.8,
        "tags": ["projector", "movie", "gaming", "4k", "presentation", "party"],
        "specs": {
            "Resolution": "True 4K UHD (3840 x 2160)",
            "Brightness": "3,000 ANSI Lumens",
            "Input Lag": "16ms Low Latency for 4K/60Hz Gaming",
            "Screen Size": "100 inch at just 6.5 feet distance"
        }
    },
    {
        "id": "PRJ-007",
        "category": "projector",
        "brand": "XGIMI",
        "name": "XGIMI Horizon Ultra 4K Projector (Dolby Vision)",
        "price_per_day": 2200,
        "stock": 2,
        "rating": 4.9,
        "tags": ["projector", "movie", "party", "4k", "presentation"],
        "specs": {
            "Light Source": "Dual Light (Laser + LED Hybrid)",
            "Brightness": "2,300 ISO Lumens with Dolby Vision HDR",
            "Audio": "Built-in Harman Kardon 24W Speakers",
            "Smart OS": "Android TV with Auto Keystone and Screen Adapt"
        }
    },
    {
        "id": "HPH-006",
        "category": "headphones",
        "brand": "Bose",
        "name": "Bose QuietComfort Ultra Wireless Headphones",
        "price_per_day": 900,
        "stock": 3,
        "rating": 4.8,
        "tags": ["travel", "music", "noise cancelling", "calls"],
        "specs": {
            "Noise Cancelling": "World-Class CustomTune Active Noise Cancellation",
            "Audio": "Bose Immersive Spatial Audio",
            "Battery": "Up to 24 Hours Battery Life",
            "Comfort": "Ultra-Soft Protein Leather Ear Cushions"
        }
    }
]

added = 0
for item in new_items:
    if item["id"] not in existing_ids:
        existing.append(item)
        added += 1

catalog_path.write_text(json.dumps(existing, indent=2), encoding="utf-8")
print(f"Added {added} new equipment items! Total: {len(existing)}")
