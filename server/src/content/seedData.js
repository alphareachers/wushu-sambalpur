const mediaPresets = {
  sparring: {
    src: "hero/sanda.webp",
    alt: "Two Wushu Sanda fighters competing in red and blue protective gear",
    kind: "photo",
  },
  training: {
    src: "sections/training.webp",
    alt: "Group of Indian Wushu athletes practicing synchronized horse stances with coach supervision",
    kind: "photo",
  },
  taolu: {
    src: "sections/taolu.webp",
    alt: "Wushu Taolu athlete executing an aerial kick with a jian straight sword",
    kind: "photo",
  },
  traditional: {
    src: "sections/traditional.webp",
    alt: "Traditional Wushu practitioner holding a wooden staff in a deep low stance",
    kind: "photo",
  },
  dojo: {
    src: "sections/dojo.webp",
    alt: "Indoor Sambalpur Wushu dojo hall with interlocking mats and weapon racks",
    kind: "photo",
  },
  arena: {
    src: "sections/arena.webp",
    alt: "Competition Wushu Lei Tai fighting arena inside a packed indoor stadium",
    kind: "photo",
  },
  judges: {
    src: "sections/judges.webp",
    alt: "Panel of Wushu judges and technical officials scoring a championship bout",
    kind: "photo",
  },
  camp: {
    src: "sections/camp.webp",
    alt: "Young athletes warming up during a Sambalpur Wushu conditioning camp",
    kind: "photo",
  },
};

export const INITIAL_SECTION_SEED = {
  news: [
    {
      id: "state-championship",
      title: "32nd Odisha State Wushu Championship Concludes with Record Participation",
      date: "2026-08-24",
      summary:
        "Sambalpur squad competed across Sanda weight divisions and Taolu routines at the state championship.",
      body: "Athletes from across Odisha gathered for the 32nd Odisha State Wushu Championship featuring competitive Sanda bouts and contemporary Taolu barehand & weapon divisions. Representatives from the Sambalpur Wushu District Association turned in disciplined performances across Senior and Junior weight brackets, reinforcing Sambalpur’s growing presence in state-level Wushu.",
      image: mediaPresets.arena,
      medals: [
        {
          athlete: "Rohan Pradhan",
          medal: "Gold",
          tier: "State",
          event: "32nd Odisha State Wushu Championship (Senior Men -65 kg Sanda)",
          trainingCentre: "Hans Nagar Wushu Centre",
          coach: "Coach S. Behera",
          year: "2026",
        },
        {
          athlete: "Sneha Patel",
          medal: "Silver",
          tier: "State",
          event: "32nd Odisha State Wushu Championship (Junior Girls Taolu)",
          trainingCentre: "Burla Wushu Training Centre",
          coach: "Coach R. Naik",
          year: "2026",
        },
      ],
    },
    {
      id: "governance-reforms",
      title: "Wushu Association of Odisha Adopts Governance Reforms",
      date: "2026-10-14",
      summary:
        "Updated administrative transparency, trial documentation, and district unit standards ratified.",
      body: "At the Special General Body Meeting, the Wushu Association of Odisha adopted modernized governance standards covering athlete registration, transparent district selection documentation, annual coach licensing, and safe-sport guidelines across every affiliated district unit including Sambalpur.",
      image: mediaPresets.dojo,
    },
    {
      id: "judges-seminar",
      title: "Odisha State Wushu Judges Seminar 2026 Completed",
      date: "2026-07-18",
      summary:
        "Technical officials refreshed IWUF Nandu scoring deductions and Lei Tai Sanda officiating rules.",
      body: "Referees, mat judges, and technical directors from Sambalpur and neighboring districts completed the 2026 Odisha State Wushu Judges Seminar. Sessions covered updated IWUF Taolu difficulty (Nandu) evaluation, compulsory deduction criteria, and Sanda ring safety protocols ahead of the upcoming championship season.",
      image: mediaPresets.judges,
    },
    {
      id: "dibyakanti-oram",
      title: "Sambalpur's Dibyakanti Oram Shines at National & Khelo India Wushu Meets",
      date: "2024-08-01",
      summary:
        "Earned Bronze medals in Junior Changquan Taolu at the 23rd Junior Nationals and Khelo India League.",
      body: "Representing Odisha from the Sambalpur District Unit, Dibyakanti Oram captured Bronze medals in Junior Changquan Taolu at both the 23rd Junior National Wushu Championship in Coimbatore and the Khelo India Women's Wushu League (South Zone) in Bagalkot, inspiring a new generation of young female athletes across Sambalpur dojos.",
      image: mediaPresets.taolu,
      medals: [
        {
          athlete: "Dibyakanti Oram",
          medal: "Bronze",
          tier: "National",
          event: "23rd Junior National Wushu Championship, Coimbatore",
          trainingCentre: "Sambalpur District Unit",
          coach: "WAO Coaching Panel",
          year: "2024",
        },
        {
          athlete: "Dibyakanti Oram",
          medal: "Bronze",
          tier: "National",
          event: "Khelo India Women's Wushu League (South Zone), Bagalkot",
          trainingCentre: "Sambalpur District Unit",
          coach: "WAO Coaching Panel",
          year: "2024",
        },
      ],
    },
  ],
  events: [
    {
      id: "winter-camp",
      title: "Sambalpur District Winter Sanda & Taolu Conditioning Camp",
      category: "Camps",
      startDate: "2027-01-12",
      endDate: "2027-01-20",
      venue: "District Indoor Hall, Sambalpur",
      summary: "Nine-day intensive conditioning, stance mechanics, and tactical sparring camp.",
      body: "Open to registered Sub-Junior, Junior, and Senior athletes from affiliated Sambalpur dojos. The winter camp focuses on explosive leg power, Taolu landing stability, Sanda ring footwork, and pre-season endurance testing under certified district coaches.",
      image: mediaPresets.camp,
    },
    {
      id: "referee-workshop",
      title: "District Wushu Referee & Taolu Scoring Workshop",
      category: "Workshops",
      startDate: "2027-02-02",
      venue: "Sambalpur Sports Complex",
      summary: "Technical certification workshop on IWUF Taolu scoring and Sanda judging rules.",
      body: "Designed for district coaches, senior athletes, and aspiring mat officials, this one-day intensive workshop walks through practical Taolu quality-of-movement deductions, Sanda bout point tallying, and video-assisted scoring reviews.",
      image: mediaPresets.judges,
    },
    {
      id: "district-championship",
      title: "Sambalpur District Wushu Championship 2027",
      category: "Tournaments",
      startDate: "2027-02-18",
      endDate: "2027-02-21",
      venue: "Veer Surendra Sai Stadium, Sambalpur",
      registration: true,
      summary:
        "Official district selection trials for Sub-Junior, Junior, and Senior state squads.",
      body: "The annual Sambalpur District Wushu Championship serves as the primary qualification gateway for the Odisha State Wushu Championship. Contact your affiliated dojo or the association office via Contact Us for weigh-in schedules and division forms.",
      image: mediaPresets.arena,
    },
    {
      id: "sports-day",
      title: "National Sports Day Wushu Demonstration & Awareness Drive",
      category: "Other Activities",
      startDate: "2026-08-29",
      venue: "Nelson Mandela Chowk, Sambalpur",
      summary: "Public weapon forms showcase, group Wushu drill, and youth awareness drive.",
      body: "Sambalpur athletes performed barehand Changquan, traditional Gunshu staff sets, and synchronized group demonstrations at Nelson Mandela Chowk to mark National Sports Day and invite students to join local dojos.",
      image: mediaPresets.traditional,
    },
  ],
  gallery: [
    {
      id: "winter-camp-1",
      title: "Winter Conditioning Camp",
      category: "Camps",
      type: "photos",
      eventId: "winter-camp",
      date: "2027-01-12",
      image: mediaPresets.camp,
      media: [
        { id: "winter-camp-1-photo-1", ...mediaPresets.camp },
        { id: "winter-camp-1-photo-2", ...mediaPresets.training },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
    {
      id: "winter-camp-2",
      title: "Group Drill & Stance Camp",
      category: "Camps",
      type: "photos",
      eventId: "winter-camp",
      date: "2027-01-12",
      image: mediaPresets.training,
      media: [
        { id: "winter-camp-2-photo-1", ...mediaPresets.camp },
        { id: "winter-camp-2-photo-2", ...mediaPresets.training },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
    {
      id: "referee-workshop-1",
      title: "Referee & Judges Clinic",
      category: "Workshops",
      type: "photos",
      eventId: "referee-workshop",
      date: "2027-02-02",
      image: mediaPresets.judges,
      media: [
        { id: "referee-workshop-1-photo-1", ...mediaPresets.judges },
        { id: "referee-workshop-1-photo-2", ...mediaPresets.taolu },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
    {
      id: "referee-workshop-2",
      title: "Taolu Technical Review",
      category: "Workshops",
      type: "photos",
      eventId: "referee-workshop",
      date: "2027-02-02",
      image: mediaPresets.taolu,
      media: [
        { id: "referee-workshop-2-photo-1", ...mediaPresets.judges },
        { id: "referee-workshop-2-photo-2", ...mediaPresets.taolu },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
    {
      id: "district-championship-1",
      title: "State Championship Arena",
      category: "Tournaments",
      type: "photos",
      eventId: "district-championship",
      date: "2027-02-18",
      image: mediaPresets.arena,
      media: [
        { id: "district-championship-1-photo-1", ...mediaPresets.arena },
        { id: "district-championship-1-photo-2", ...mediaPresets.sparring },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
    {
      id: "district-championship-2",
      title: "Sanda & Podium Moments",
      category: "Tournaments",
      type: "photos",
      eventId: "district-championship",
      date: "2027-02-18",
      image: mediaPresets.sparring,
      media: [
        { id: "district-championship-2-photo-1", ...mediaPresets.arena },
        { id: "district-championship-2-photo-2", ...mediaPresets.sparring },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
    {
      id: "sports-day-1",
      title: "Traditional Weapon Demo",
      category: "Other Activities",
      type: "photos",
      eventId: "sports-day",
      date: "2026-08-29",
      image: mediaPresets.traditional,
      media: [
        { id: "sports-day-1-photo-1", ...mediaPresets.traditional },
        { id: "sports-day-1-photo-2", ...mediaPresets.dojo },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
    {
      id: "sports-day-2",
      title: "Dojo Heritage & Practice",
      category: "Other Activities",
      type: "photos",
      eventId: "sports-day",
      date: "2026-08-29",
      image: mediaPresets.dojo,
      media: [
        { id: "sports-day-2-photo-1", ...mediaPresets.traditional },
        { id: "sports-day-2-photo-2", ...mediaPresets.dojo },
      ],
      summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
    },
  ],
  dojos: [
    {
      id: "shaolin-kung-fu",
      title: "Shaolin Kung Fu Wushu Association",
      locality: "Hans Nagar",
      location: "Hans Nagar, Kacheri Road / Ring Road, Sambalpur – 768001",
      instructor: "Senior Coach Subash Behera",
      contact: "+91 00000 00001 (Sample)",
      training: "Sanda, Taolu, Self-Defense & Youth Camps • Mon–Sat, 6:00 AM & 5:30 PM.",
      image: mediaPresets.dojo,
    },
    {
      id: "burla",
      title: "Burla Wushu Training Centre",
      locality: "Burla",
      location: "Burla Sports Ground Complex, Sambalpur – 768017",
      instructor: "Coach Rakesh Naik",
      contact: "+91 00000 00002 (Sample)",
      training:
        "Sub-Junior & Junior Taolu (Changquan, Nanquan) & Weapons • Mon–Sat, 6:00 AM – 8:00 AM.",
      image: mediaPresets.camp,
    },
  ],
  members: [
    {
      id: "member-1",
      title: "Shri Rajesh Kumar Mishra",
      designation: "President",
      bio: "Leads the association vision, institutional partnerships, and district growth strategy across Sambalpur.",
    },
    {
      id: "member-2",
      title: "Shri Debasis Panda",
      designation: "Vice President",
      reportsTo: "member-1",
      bio: "Oversees district operations, inter-dojo coordination, and championship logistics.",
    },
    {
      id: "member-3",
      title: "Coach Subash Behera",
      designation: "General Secretary",
      reportsTo: "member-1",
      bio: "Manages official state/national affiliations, trial records, and technical administration.",
    },
    {
      id: "member-4",
      title: "Smt. Rashmita Nayak",
      designation: "Joint Secretary",
      reportsTo: "member-3",
      bio: "Coordinates athlete registration, women in Wushu initiatives, and camp scheduling.",
    },
    {
      id: "member-5",
      title: "Shri Pradeep Kumar Sahu",
      designation: "Treasurer",
      reportsTo: "member-2",
      bio: "Maintains transparent financial records, tournament budgets, and athlete kit grants.",
    },
    {
      id: "member-6",
      title: "Coach Rakesh Naik",
      designation: "Chief Technical Director",
      reportsTo: "member-3",
      bio: "Directs Sanda & Taolu coaching standards, referee seminars, and selection panels.",
    },
  ],
  recognitions: [
    {
      id: "wao",
      title: "Wushu Association of Odisha (WAO)",
      summary:
        "Official state governing body for Wushu in Odisha (est. 1992), overseeing affiliated district units including Sambalpur.",
      body: "Founded in 1992, the Wushu Association of Odisha (WAO) governs state championships, coaching clinics, referee certification, and Odisha squad selections for national tournaments.",
    },
    {
      id: "wai",
      title: "Wushu Association of India (WAI)",
      summary:
        "National governing body founded in 1989, recognized by Govt. of India (1993) and affiliated with IOA (2006).",
      body: "The Wushu Association of India (WAI) represents Indian Wushu within the International Wushu Federation (IWUF), organizing Senior/Junior National Championships and Khelo India Leagues nationwide.",
    },
    {
      id: "ooa",
      title: "Odisha Olympic Association (OOA) & Dept. of Sports & Youth Services",
      summary:
        "State-level institutional recognition supporting Wushu championships, coaching camps, and athlete pathways.",
      body: "State Olympic and Government of Odisha sports recognition strengthens grassroots camps, stadium access, and athlete welfare programmes across districts.",
    },
  ],
  testimonials: [
    {
      id: "t-athlete",
      quote:
        "Stepping onto the Junior National and Khelo India mats started on the Sambalpur training floor. Our coaches break down every Changquan stance and aerial jump until confidence replaces hesitation.",
      author: "Dibyakanti Oram",
      role: "National Junior & Khelo India Taolu Bronze Medalist",
      tag: "Taolu Athlete",
    },
    {
      id: "t-parent",
      quote:
        "Enrolling my daughter at an affiliated Sambalpur dojo transformed her focus and self-discipline. Camps and daily training are structured, safe, and respectful, and she carries those values into her studies every day.",
      author: "Smt. Mamata Patel",
      role: "Parent of Sub-Junior Taolu Athlete · Burla Centre",
      tag: "Parent Voice",
    },
    {
      id: "t-coach",
      quote:
        "Transparent selection trials and annual referee clinics have raised the competitive standard across Sambalpur. Every serious athlete here now sees a clear path to Odisha and India squads.",
      author: "Coach Subash Behera",
      role: "Senior Sanda Coach & General Secretary · Hans Nagar",
      tag: "District Coaching",
    },
  ],
  faqs: [
    {
      id: "faq-sanda-taolu",
      question: "What is the difference between Sanda and Taolu in Wushu?",
      answer:
        "Taolu involves choreographed barehand and weapon forms judged on precision, balance, speed, and acrobatics, while Sanda is full-contact combat combining punching, kicking, and wrestling throws.",
    },
    {
      id: "faq-eligibility",
      question: "Who can join the Sambalpur Wushu District Association?",
      answer:
        "Students and athletes aged 6 and above from across Sambalpur district can enroll through any association-affiliated dojo.",
    },
    {
      id: "faq-state-trials",
      question: "How do athletes qualify for the Odisha State Wushu Championship?",
      answer:
        "Athletes must register through an affiliated dojo, join seasonal conditioning camps, and place in official District Selection Trials.",
    },
  ],
};
