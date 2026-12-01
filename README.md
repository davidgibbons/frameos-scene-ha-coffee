# Home Assistant Coffee

A FrameOS scene that shows how old the coffee in the pot is: a mug that empties as the pot goes stale.

It reads the brew time from a Home Assistant `input_datetime`, using the FrameOS account's Home Assistant URL and access token. A Home Assistant automation sets that helper when the coffee machine's plug draws brewing power.

## Home Assistant setup

You need a smart plug that reports power, with the coffee machine plugged into it.

1. **Create the helper.** Settings → Devices & services → Helpers → Create helper → Date and/or time. Name it `Coffee brewed at` and pick **Date and time**. Its entity is `input_datetime.coffee_brewed_at`, the scene's default.
2. **Create the automation.** Settings → Automations → Create automation → Edit in YAML, and paste this. Replace `sensor.coffee_machine_power` with your plug's power sensor:

   ```yaml
   alias: Coffee - record brew time
   description: Sets input_datetime.coffee_brewed_at when the coffee machine starts brewing.
   mode: single
   triggers:
     - trigger: numeric_state
       entity_id: sensor.coffee_machine_power
       above: 500
       for:
         seconds: 30
   conditions:
     # A plug coming back from unavailable is not a brew.
     - condition: template
       value_template: "{{ trigger.from_state.state not in ['unavailable', 'unknown'] }}"
   actions:
     - action: input_datetime.set_datetime
       target:
         entity_id: input_datetime.coffee_brewed_at
       data:
         timestamp: "{{ now().timestamp() }}"
   ```

3. **Tune the threshold.** After a brew, check the power sensor's history. Set `above` below the brewing draw and above anything the machine draws otherwise, such as a hot plate that cycles; if the hot plate crosses it, every cycle resets the brew time. Make sure the plug's power sensor is enabled: some integrations add it disabled.

Until the first brew, the helper holds midnight, so the screen reads as many hours old.

## Install

In FrameOS, add a repository with this URL (the raw `repository.json`, not the GitHub page):

```
https://raw.githubusercontent.com/davidgibbons/frameos-scene-ha-coffee/main/repository.json
```

Or import `ha-coffee.zip` directly.

## Settings

Set these on the scene in FrameOS. The pot starts as "Fresh pot", and each time setting is the age a later stage starts; keep them in increasing order.

| Setting | Default | What it does |
| --- | --- | --- |
| Entity | `input_datetime.coffee_brewed_at` | The helper holding the brew time |
| Still good after (minutes) | 30 | Ends "Fresh pot" and the steam over the mug |
| Getting stale after (hours) | 4 | Starts "Getting stale" |
| Brew a new pot after (hours) | 8 | Starts "Brew a new pot"; the mug is empty from here |
| Sad face after (hours) | 12 | The mug frowns |

The brew time is shown in Home Assistant's timezone, whatever the frame's clock is set to.

On a backlit LCD, the layout shifts a few pixels each minute.

To turn the screen off at night, set the frame's timezone, then in the frame's **Schedule** add the scene's **screenOff** event at bedtime and **screenOn** in the morning. They only work while this scene is the one showing. A frame's button that toggles the screen still turns it on in between.

## Build

Edit `app.tsx` or `config.json`, then run `python3 build.py` and commit the rebuilt `ha-coffee.zip`. The settings' definitions and defaults live in `scene/scenes.json`.
