variable "aws_region" {
  description = "Region for the site bucket and all non-CloudFront resources."
  type        = string
  default     = "us-west-2"
}

variable "domain_name" {
  description = "Apex domain; the canonical origin for the site."
  type        = string
  default     = "playmotodle.com"
}

variable "github_repository" {
  description = "owner/repo allowed to assume the deploy role."
  type        = string
  default     = "notori0us/motodle"
}

variable "github_branch" {
  description = "Branch ref allowed to assume the deploy role."
  type        = string
  default     = "main"
}

variable "name_prefix" {
  description = "Prefix for every named resource."
  type        = string
  default     = "motodle"
}

variable "content_security_policy" {
  description = "CSP served on every response. Verified against the built app."
  type        = string
  default     = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'"
}

# GitHub now issues OIDC subjects in an "immutable" form that embeds numeric ids
# (repo:OWNER@OWNER_ID/REPO@REPO_ID:ref:...). The trust policy accepts both forms.
# Find them with: gh api repos/notori0us/motodle --jq '.owner.id, .id'
variable "github_owner_id" {
  description = "Numeric id of the GitHub owner (org/user) for the immutable OIDC subject."
  type        = number
  default     = 2278744
}

variable "github_repository_id" {
  description = "Numeric id of the GitHub repository for the immutable OIDC subject."
  type        = number
  default     = 1355164768
}

# Ownership transfers: set this to the new owner BEFORE transferring so the deploy role trusts
# both owners' subjects through the move; flip github_repository/github_owner_id and set it back
# to null afterwards. Used 2026-09-04 for reenchree -> notori0us (repo id survives, owner id does not).
variable "github_transfer_to" {
  description = "Owner the repository is being transferred to; null when no transfer is in flight."
  type = object({
    owner    = string
    owner_id = number
  })
  default = null
}

# Null by default, deliberately: this repo goes public and the tree must carry no email address.
# Set as the repository secret ALERT_EMAIL (the workflow passes it as TF_VAR_alert_email); until then the topic
# and alarms exist but nothing is subscribed, and the plan still succeeds.
variable "alert_email" {
  description = "Address that receives the CloudFront CloudWatch alarm notifications; null = no subscription yet."
  type        = string
  sensitive   = true
  nullable    = true
  default     = null
}
