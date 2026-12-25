-- How loud each part of a recording is: one byte per bar, 0 to 100. NULL for everything else and for older files.
ALTER TABLE media ADD COLUMN waveform BLOB;
