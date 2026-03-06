service FlagService {
    // 1. Get the current active value (Variation)
    function getFlagValue(flagId: String)      returns String;
    // 2. Get the full metadata (Additional Properties)
    function getFlagMetadata(flagId: String)   returns String;
    // Fetches all
    function exportAllFlags(flagId: String)    returns String;
    function evaluateAllFlags(flagIds: String) returns String;
}
