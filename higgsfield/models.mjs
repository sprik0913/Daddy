// Generated from the schemas at https://docs.higgsfield.ai/llms-full.txt (January 2027).
export default [
 {
  "id": "soul2",
  "name": "Soul 2",
  "blurb": "Higgsfield’s realistic people and fashion look",
  "kind": "image",
  "text": {
   "path": "higgsfield-ai/soul/v2/standard",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "9:16",
      "16:9",
      "4:3",
      "3:4",
      "1:1",
      "2:3",
      "3:2"
     ],
     "default": "1:1"
    },
    "resolution": {
     "type": "string",
     "enum": [
      "720p",
      "1080p"
     ],
     "default": "720p"
    },
    "batch_size": {
     "type": "integer",
     "enum": [
      1,
      4
     ],
     "default": 1
    },
    "enhance_prompt": {
     "type": "boolean",
     "default": false
    }
   },
   "images": {}
  },
  "styles": true
 },
 {
  "id": "soul-cinema",
  "name": "Soul Cinema",
  "blurb": "Film-still images",
  "kind": "image",
  "text": {
   "path": "higgsfield-ai/soul/cinema",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "9:16",
      "16:9",
      "4:3",
      "3:4",
      "1:1",
      "2:3",
      "3:2"
     ],
     "default": "1:1"
    },
    "resolution": {
     "type": "string",
     "enum": [
      "720p",
      "1080p"
     ],
     "default": "720p"
    },
    "batch_size": {
     "type": "integer",
     "enum": [
      1,
      4
     ],
     "default": 1
    },
    "enhance_prompt": {
     "type": "boolean",
     "default": false
    }
   },
   "images": {}
  }
 },
 {
  "id": "z-image",
  "name": "Z-Image Turbo",
  "blurb": "Quick drafts",
  "kind": "image",
  "text": {
   "path": "z-image/turbo",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "1:1",
      "2:3",
      "3:2",
      "3:4",
      "4:3",
      "7:9",
      "9:7",
      "9:16",
      "16:9",
      "21:9"
     ],
     "default": "1:1"
    },
    "resolution": {
     "type": "string",
     "enum": [
      "1k",
      "2k"
     ],
     "default": "1k"
    }
   },
   "images": {}
  }
 },
 {
  "id": "grok-image",
  "name": "Grok Image 2",
  "blurb": "Create, or edit photos you add",
  "kind": "image",
  "text": {
   "path": "xai/grok-imagine-image-2.0",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "auto",
      "1:1",
      "1:2",
      "2:1",
      "3:2",
      "2:3",
      "4:3",
      "3:4",
      "16:9",
      "9:16"
     ],
     "default": "auto"
    },
    "resolution": {
     "type": "string",
     "enum": [
      "1k",
      "2k"
     ],
     "default": "1k"
    },
    "quality": {
     "type": "string",
     "enum": [
      "low",
      "medium"
     ],
     "default": "medium"
    }
   },
   "images": {
    "image_urls": 10
   }
  },
  "image": {
   "path": "xai/grok-imagine-image-2.0",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "auto",
      "1:1",
      "1:2",
      "2:1",
      "3:2",
      "2:3",
      "4:3",
      "3:4",
      "16:9",
      "9:16"
     ],
     "default": "auto"
    },
    "resolution": {
     "type": "string",
     "enum": [
      "1k",
      "2k"
     ],
     "default": "1k"
    },
    "quality": {
     "type": "string",
     "enum": [
      "low",
      "medium"
     ],
     "default": "medium"
    }
   },
   "images": {
    "image_urls": 10
   }
  }
 },
 {
  "id": "kling3-turbo",
  "name": "Kling 3 Turbo",
  "blurb": "Simple clips up to 15 seconds, no sound control",
  "kind": "video",
  "text": {
   "path": "kling-video/v3.0-turbo/text-to-video",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "16:9",
      "9:16",
      "1:1"
     ],
     "default": "16:9"
    },
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 3,
     "maximum": 15
    },
    "resolution": {
     "type": "string",
     "enum": [
      "720p",
      "1080p"
     ],
     "default": "720p"
    }
   },
   "images": {}
  },
  "image": {
   "path": "kling-video/v3.0-turbo/image-to-video",
   "required": [
    "prompt",
    "image_url"
   ],
   "fields": {
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 3,
     "maximum": 15
    },
    "resolution": {
     "type": "string",
     "enum": [
      "720p",
      "1080p"
     ],
     "default": "720p"
    }
   },
   "images": {
    "image_url": 1
   }
  }
 },
 {
  "id": "kling3-pro",
  "name": "Kling 3 Pro",
  "blurb": "Sound, plus first and last frame",
  "kind": "video",
  "text": {
   "path": "kling-video/v3.0/pro/text-to-video",
   "required": [],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "16:9",
      "9:16",
      "1:1"
     ],
     "default": "16:9"
    },
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 3,
     "maximum": 15
    },
    "sound": {
     "type": "string",
     "enum": [
      "on",
      "off"
     ],
     "default": "on"
    }
   },
   "images": {}
  },
  "image": {
   "path": "kling-video/v3.0/pro/image-to-video",
   "required": [
    "image_url"
   ],
   "fields": {
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 3,
     "maximum": 15
    },
    "sound": {
     "type": "string",
     "enum": [
      "on",
      "off"
     ],
     "default": "on"
    }
   },
   "images": {
    "image_url": 1,
    "last_image_url": 1
   }
  }
 },
 {
  "id": "seedance25",
  "name": "Seedance 2.5",
  "blurb": "Up to 30 seconds with sound",
  "kind": "video",
  "text": {
   "path": "bytedance/seedance-2.5/text-to-video",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "16:9",
      "4:3",
      "1:1",
      "3:4",
      "9:16",
      "21:9"
     ],
     "default": "16:9"
    },
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 4,
     "maximum": 30
    },
    "resolution": {
     "type": "string",
     "enum": [
      "480p",
      "720p",
      "1080p"
     ],
     "default": "720p"
    },
    "generate_audio": {
     "type": "boolean",
     "default": true
    }
   },
   "images": {}
  },
  "image": {
   "path": "bytedance/seedance-2.5/image-to-video",
   "required": [
    "image_url"
   ],
   "fields": {
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 4,
     "maximum": 30
    },
    "resolution": {
     "type": "string",
     "enum": [
      "480p",
      "720p",
      "1080p"
     ],
     "default": "720p"
    },
    "generate_audio": {
     "type": "boolean",
     "default": true
    }
   },
   "images": {
    "image_url": 1,
    "end_image_url": 1
   }
  }
 },
 {
  "id": "wan3",
  "name": "Wan 3",
  "blurb": "2 to 30 seconds with sound",
  "kind": "video",
  "text": {
   "path": "alibaba/wan-3.0/text-to-video",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "16:9",
      "4:3",
      "1:1",
      "3:4",
      "9:16",
      "adaptive"
     ],
     "default": "adaptive"
    },
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 2,
     "maximum": 30
    },
    "resolution": {
     "type": "string",
     "enum": [
      "480p",
      "720p",
      "1080p"
     ],
     "default": "1080p"
    },
    "generate_audio": {
     "type": "boolean",
     "default": true
    }
   },
   "images": {}
  },
  "image": {
   "path": "alibaba/wan-3.0/image-to-video",
   "required": [
    "prompt",
    "image_url"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "16:9",
      "4:3",
      "1:1",
      "3:4",
      "9:16",
      "adaptive"
     ],
     "default": "adaptive"
    },
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 2,
     "maximum": 30
    },
    "resolution": {
     "type": "string",
     "enum": [
      "480p",
      "720p",
      "1080p"
     ],
     "default": "1080p"
    },
    "generate_audio": {
     "type": "boolean",
     "default": true
    }
   },
   "images": {
    "image_url": 1,
    "end_image_url": 1
   }
  }
 },
 {
  "id": "hailuo",
  "name": "Hailuo 2.3",
  "blurb": "6 or 10 second clips",
  "kind": "video",
  "text": {
   "path": "minimax/hailuo-2.3/standard/text-to-video",
   "required": [
    "prompt"
   ],
   "fields": {
    "duration": {
     "type": "integer",
     "enum": [
      6,
      10
     ],
     "default": 6
    }
   },
   "images": {}
  },
  "image": {
   "path": "minimax/hailuo-2.3/standard/image-to-video",
   "required": [
    "prompt",
    "image_url"
   ],
   "fields": {
    "duration": {
     "type": "integer",
     "enum": [
      6,
      10
     ],
     "default": 6
    }
   },
   "images": {
    "image_url": 1
   }
  }
 },
 {
  "id": "cinema4",
  "name": "Cinema Studio 4",
  "blurb": "Choose the lens, light and camera move",
  "kind": "video",
  "text": {
   "path": "higgsfield/cinema-studio/4.0",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "16:9",
      "4:3",
      "1:1",
      "3:4",
      "9:16",
      "21:9"
     ],
     "default": "16:9"
    },
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 4,
     "maximum": 30
    },
    "resolution": {
     "type": "string",
     "enum": [
      "480p",
      "720p"
     ],
     "default": "720p"
    },
    "generate_audio": {
     "type": "boolean",
     "default": true
    },
    "genre": {
     "type": "string",
     "enum": [
      "epic",
      "drama",
      "noir",
      "comedy",
      "horror",
      "action"
     ]
    },
    "era": {
     "type": "string",
     "enum": [
      "1960s",
      "1980s",
      "1990s",
      "2000s",
      "2020s"
     ]
    },
    "light": {
     "type": "string",
     "enum": [
      "silhouette",
      "practicals",
      "window",
      "overhead-fall",
      "contre-jour",
      "soft-cross"
     ]
    },
    "pacing": {
     "type": "string",
     "enum": [
      "chaotic",
      "dynamic",
      "calm",
      "single-shot"
     ]
    },
    "camera_movement": {
     "type": "string",
     "enum": [
      "snorricam",
      "robot-arm",
      "tilt-up",
      "rack-focus",
      "tilt-down",
      "pov",
      "pan-left",
      "crane-up",
      "pan-right",
      "crane-down",
      "side-tracking",
      "pedestal-up",
      "pedestal-down",
      "handheld",
      "tracking",
      "drone-orbit",
      "dolly-zoom",
      "aerial-pullback",
      "static-shot",
      "bullet-time",
      "whip-pan",
      "slow-zoom-in",
      "arc-left",
      "slow-zoom-out",
      "arc-right",
      "truck-right",
      "dolly-in",
      "truck-left",
      "dolly-out",
      "slider-right",
      "crush-zoom",
      "slider-left",
      "helicopter-shot"
     ]
    },
    "camera_lens": {
     "type": "string",
     "enum": [
      "clean-sharp",
      "anamorphic",
      "vintage-anamorphic",
      "warm-vintage",
      "halation-vintage"
     ]
    },
    "camera_model": {
     "type": "string",
     "enum": [
      "modern",
      "35mm-film",
      "8mm-film",
      "dv-camcorder"
     ]
    },
    "camera_aperture": {
     "type": "string",
     "enum": [
      "f14-wide-open",
      "f4-moderate",
      "f11-deep-focus"
     ]
    },
    "color_palette": {
     "type": "string",
     "enum": [
      "static-noon",
      "twilight-fable",
      "back-row-kissing-seats",
      "on-the-other-side-of-the-porthole",
      "the-emerald-ambush",
      "highway-standoff",
      "the-faded-fresco",
      "oil-ochre",
      "the-mountain-convent",
      "ghost-in-the-code",
      "pink-velvet",
      "two-days-to-the-horizon",
      "industrial-fog",
      "stairs-go-up",
      "field-post",
      "home-is-the-next-gas-station",
      "glossy-flesh",
      "the-crimson-ballet",
      "neon-rain-at-midnight",
      "the-morning-after-rain",
      "the-iron-borough",
      "the-ground",
      "the-investigation",
      "turquoise-mirage",
      "a-dream-in-color",
      "breakfast-on-schedule",
      "favela-gold",
      "a-hotel-for-one",
      "after-dark",
      "crimson-vigi",
      "the-neighbors-saw-everything",
      "the-grey-channel",
      "mirage-at-noon",
      "bubblegum-boulevard",
      "yellow-room",
      "the-earth-keeps-things-reluctantly",
      "tropic-fever-dream",
      "bioluminescent-night",
      "dont-turn-it-off-im-watching",
      "the-silk-curtain-falls",
      "the-butterfly",
      "playtime",
      "wallpaper-romance",
      "overtime",
      "the-way-home-is-longer",
      "everyone-speaks-in-whispers",
      "runaway-summer",
      "amber-wasteland",
      "the-circus",
      "gasoline-sunset"
     ]
    }
   },
   "images": {
    "image_urls": 30
   }
  },
  "image": {
   "path": "higgsfield/cinema-studio/4.0",
   "required": [
    "prompt"
   ],
   "fields": {
    "aspect_ratio": {
     "type": "string",
     "enum": [
      "16:9",
      "4:3",
      "1:1",
      "3:4",
      "9:16",
      "21:9"
     ],
     "default": "16:9"
    },
    "duration": {
     "type": "integer",
     "default": 5,
     "minimum": 4,
     "maximum": 30
    },
    "resolution": {
     "type": "string",
     "enum": [
      "480p",
      "720p"
     ],
     "default": "720p"
    },
    "generate_audio": {
     "type": "boolean",
     "default": true
    },
    "genre": {
     "type": "string",
     "enum": [
      "epic",
      "drama",
      "noir",
      "comedy",
      "horror",
      "action"
     ]
    },
    "era": {
     "type": "string",
     "enum": [
      "1960s",
      "1980s",
      "1990s",
      "2000s",
      "2020s"
     ]
    },
    "light": {
     "type": "string",
     "enum": [
      "silhouette",
      "practicals",
      "window",
      "overhead-fall",
      "contre-jour",
      "soft-cross"
     ]
    },
    "pacing": {
     "type": "string",
     "enum": [
      "chaotic",
      "dynamic",
      "calm",
      "single-shot"
     ]
    },
    "camera_movement": {
     "type": "string",
     "enum": [
      "snorricam",
      "robot-arm",
      "tilt-up",
      "rack-focus",
      "tilt-down",
      "pov",
      "pan-left",
      "crane-up",
      "pan-right",
      "crane-down",
      "side-tracking",
      "pedestal-up",
      "pedestal-down",
      "handheld",
      "tracking",
      "drone-orbit",
      "dolly-zoom",
      "aerial-pullback",
      "static-shot",
      "bullet-time",
      "whip-pan",
      "slow-zoom-in",
      "arc-left",
      "slow-zoom-out",
      "arc-right",
      "truck-right",
      "dolly-in",
      "truck-left",
      "dolly-out",
      "slider-right",
      "crush-zoom",
      "slider-left",
      "helicopter-shot"
     ]
    },
    "camera_lens": {
     "type": "string",
     "enum": [
      "clean-sharp",
      "anamorphic",
      "vintage-anamorphic",
      "warm-vintage",
      "halation-vintage"
     ]
    },
    "camera_model": {
     "type": "string",
     "enum": [
      "modern",
      "35mm-film",
      "8mm-film",
      "dv-camcorder"
     ]
    },
    "camera_aperture": {
     "type": "string",
     "enum": [
      "f14-wide-open",
      "f4-moderate",
      "f11-deep-focus"
     ]
    },
    "color_palette": {
     "type": "string",
     "enum": [
      "static-noon",
      "twilight-fable",
      "back-row-kissing-seats",
      "on-the-other-side-of-the-porthole",
      "the-emerald-ambush",
      "highway-standoff",
      "the-faded-fresco",
      "oil-ochre",
      "the-mountain-convent",
      "ghost-in-the-code",
      "pink-velvet",
      "two-days-to-the-horizon",
      "industrial-fog",
      "stairs-go-up",
      "field-post",
      "home-is-the-next-gas-station",
      "glossy-flesh",
      "the-crimson-ballet",
      "neon-rain-at-midnight",
      "the-morning-after-rain",
      "the-iron-borough",
      "the-ground",
      "the-investigation",
      "turquoise-mirage",
      "a-dream-in-color",
      "breakfast-on-schedule",
      "favela-gold",
      "a-hotel-for-one",
      "after-dark",
      "crimson-vigi",
      "the-neighbors-saw-everything",
      "the-grey-channel",
      "mirage-at-noon",
      "bubblegum-boulevard",
      "yellow-room",
      "the-earth-keeps-things-reluctantly",
      "tropic-fever-dream",
      "bioluminescent-night",
      "dont-turn-it-off-im-watching",
      "the-silk-curtain-falls",
      "the-butterfly",
      "playtime",
      "wallpaper-romance",
      "overtime",
      "the-way-home-is-longer",
      "everyone-speaks-in-whispers",
      "runaway-summer",
      "amber-wasteland",
      "the-circus",
      "gasoline-sunset"
     ]
    }
   },
   "images": {
    "image_urls": 30
   }
  }
 }
];
