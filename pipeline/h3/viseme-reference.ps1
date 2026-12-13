# Private batch adapter. Accept UTF-8 text via a JSON file, never via script interpolation.
param([Parameter(Mandatory=$true)][string]$Directory)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $voice = $synth.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'en-US' } | Select-Object -First 1
    if (!$voice) { throw 'No local English US speech voice' }
    $synth.SelectVoice($voice.VoiceInfo.Name)
    Register-ObjectEvent -InputObject $synth -EventName VisemeReached -SourceIdentifier 'H3Viseme'
    $lines = Get-Content -LiteralPath (Join-Path $Directory 'lines.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $index = 0
    foreach ($line in $lines) {
        $synth.SetOutputToWaveFile((Join-Path $Directory "$index.wav"))
        $synth.Speak([string]$line)
        $synth.SetOutputToNull()
        $events = @(Get-Event -SourceIdentifier 'H3Viseme' -ErrorAction SilentlyContinue)
        $cues = foreach ($eventItem in $events) {
            $v = $eventItem.SourceEventArgs
            [PSCustomObject]@{ t = $v.AudioPosition.TotalSeconds; id = $v.Viseme }
            Remove-Event -EventIdentifier $eventItem.EventIdentifier
        }
        ConvertTo-Json -InputObject @($cues) -Compress | Set-Content -LiteralPath (Join-Path $Directory "$index.json") -Encoding ASCII
        $index++
    }
} finally {
    Unregister-Event -SourceIdentifier 'H3Viseme' -ErrorAction SilentlyContinue
    $synth.Dispose()
}
