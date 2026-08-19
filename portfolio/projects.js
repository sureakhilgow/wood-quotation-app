/**
 * UKD Industries — Portfolio project data
 *
 * ⚠ SAMPLE CONTENT. These six entries are illustrative examples written to
 * show the gallery working, not records of completed jobs. Replace the titles,
 * localities, dimensions and copy with real projects (and add photographs)
 * before the site is published. See portfolio/README.md.
 *
 * Each entry:
 *   id          unique slug, used for deep links (#work/<id>)
 *   type        wardrobe | tv_unit | kitchen_module   (matches the backend unit types)
 *   title       project name
 *   location    locality / area
 *   finish      one of the five finishes on the rate card
 *   summary     one line for the card
 *   detail      longer paragraph for the dialog
 *   spec        dimensions and options — drives the elevation drawing
 *   carcassSpec optional override used only for the panel-area estimate
 *   hardware    list of the main hardware and accessories used
 *   timeline    build + install duration
 */
(function (global) {
    'use strict';

    const PROJECTS = [
        {
            id: 'whitefield-master-wardrobe',
            type: 'wardrobe',
            title: 'Master Bedroom Wardrobe',
            location: 'Whitefield',
            finish: 'Matte Laminate',
            summary: 'A two-section hinged wardrobe with a full-width loft and an internal drawer bank.',
            detail: 'Seven feet of hanging and shelf storage across two sections, with the loft built as its own '
                + 'carcass so it can be lifted into place separately. The drawer bank sits in the right-hand '
                + 'section on telescopic channels, leaving a full-height hanging column on the left.',
            spec: { type: 'wardrobe', H: 7, W: 5, D: 1.5, partitions: 1, shelves: 4, drawers: 3, loft: true, loftHeight: 1.5 },
            hardware: ['Soft-close hinges ×8', 'Telescopic channels ×3 pairs', 'Profile handles ×4', 'Mirror on the left shutter'],
            timeline: '3 weeks from measure to handover',
        },
        {
            id: 'indiranagar-sliding-wardrobe',
            type: 'wardrobe',
            title: 'Sliding Wardrobe, Guest Room',
            location: 'Indiranagar',
            finish: 'Acrylic',
            summary: 'Eight feet of sliding shutters in a room too narrow for hinged doors.',
            detail: 'The room left only 2.5 ft of clearance at the foot of the bed, so the shutters slide on a '
                + 'top-hung track rather than swinging out. Three sections behind the doors: long hanging, '
                + 'shelf storage and a shoe stack.',
            spec: { type: 'wardrobe', H: 8, W: 7, D: 2, partitions: 2, shelves: 3, drawers: 2, sliding: true, loft: false },
            hardware: ['Top-hung sliding track', 'Telescopic channels ×2 pairs', 'Recessed handles', 'LED strip lighting'],
            timeline: '4 weeks from measure to handover',
        },
        {
            id: 'koramangala-floating-console',
            type: 'tv_unit',
            title: 'Floating Media Console',
            location: 'Koramangala',
            finish: 'Natural Veneer',
            summary: 'A wall-hung console under book-matched veneer panelling, with the cabling boxed in behind.',
            detail: 'The console carries no legs — it is bracketed off the wall so the floor reads unbroken. '
                + 'Veneer for the panelling was book-matched across the full width so the grain runs '
                + 'continuously behind the screen, and every socket sits inside the panelled cavity.',
            spec: { type: 'tv_unit', H: 1.6, W: 8, D: 1.5, partitions: 2, shelves: 0, drawers: 3, panelling: true, panelHeight: 4.5, floating: true },
            carcassSpec: { type: 'tv_unit', H: 1.6, W: 8, D: 1.5, partitions: 2, drawers: 3 },
            hardware: ['Drawer slides ×3 pairs', 'Push-to-open drawer faces', 'Concealed cable channel', 'Magnetic catches'],
            timeline: '2 weeks from measure to handover',
        },
        {
            id: 'hsr-storage-wall',
            type: 'tv_unit',
            title: 'Media Wall with Storage',
            location: 'HSR Layout',
            finish: 'Matte Laminate',
            summary: 'Open display bays flanking the screen, closed storage below, one continuous run.',
            detail: 'Built as a single elevation so the joints line up across the wall: a low console with '
                + 'four closed sections, and open bays either side of the screen for books and speakers. '
                + 'Shelf heights were set around the client’s existing hi-fi.',
            spec: { type: 'tv_unit', H: 2.2, W: 9, D: 1.5, partitions: 3, shelves: 2, drawers: 0, panelling: true, panelHeight: 4, openBays: true },
            hardware: ['Soft-close hinges ×8', 'Profile handles ×4', 'Adjustable shelf pins', 'LED strip lighting'],
            timeline: '3 weeks from measure to handover',
        },
        {
            id: 'jayanagar-l-kitchen',
            type: 'kitchen_module',
            title: 'L-Shaped Modular Kitchen',
            location: 'Jayanagar',
            finish: 'High Gloss Laminate',
            summary: 'Four base modules, three wall modules and a tall unit, wrapped around a chimney bay.',
            detail: 'The long leg carries the hob and chimney; the return holds the sink and a tall unit for '
                + 'the oven and pantry. Base modules nearest the hob are drawers rather than shutters, so '
                + 'the pans come out without anyone kneeling on the floor.',
            spec: { type: 'kitchen_module', H: 9, W: 11, D: 2, base: 4, wall: 3, drawers: 3, tall: true, hood: true, baseHeight: 2.85, wallHeight: 2.4 },
            carcassSpec: { type: 'kitchen_module', H: 2.85, W: 11, D: 2, partitions: 3, shelves: 2, drawers: 3 },
            hardware: ['Drawer slides ×3 pairs', 'Soft-close hinges ×12', 'Profile handles ×7', 'Cabinet locks ×2'],
            timeline: '5 weeks from measure to handover',
        },
        {
            id: 'electronic-city-compact-kitchen',
            type: 'kitchen_module',
            title: 'Compact Straight Kitchen',
            location: 'Electronic City',
            finish: 'PU Paint',
            summary: 'A single eight-foot run in a rented flat — everything demountable, nothing drilled twice.',
            detail: 'A straight run sized to the existing plumbing, sprayed in a soft off-white PU. The client '
                + 'wanted to take the units with them at the end of the lease, so the modules unbolt from '
                + 'each other and the counter lifts off in two pieces.',
            spec: { type: 'kitchen_module', H: 8.5, W: 8, D: 2, base: 3, wall: 3, drawers: 2, tall: false, hood: true, baseHeight: 2.85, wallHeight: 2.2 },
            carcassSpec: { type: 'kitchen_module', H: 2.85, W: 8, D: 2, partitions: 2, shelves: 2, drawers: 2 },
            hardware: ['Drawer slides ×2 pairs', 'Soft-close hinges ×8', 'Profile handles ×5', 'Magnetic catches ×4'],
            timeline: '3 weeks from measure to handover',
        },
    ];

    const TYPE_LABELS = {
        wardrobe: 'Wardrobe',
        tv_unit: 'Media unit',
        kitchen_module: 'Kitchen',
    };

    global.UKD = global.UKD || {};
    global.UKD.projects = PROJECTS;
    global.UKD.typeLabels = TYPE_LABELS;
})(window);
