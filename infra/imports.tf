# One-shot rebuild of the state after leaving HCP Terraform (HCSEC-2026-64): the old state was
# never retrievable, so everything live is re-adopted here. Delete this file once applied.
# Not importable, so the first apply "creates" it without changing anything real:
# aws_acm_certificate_validation.site.

locals {
  import_account = "051946164308"
  import_zone    = "Z068366433JSADZ25QFLX"
  import_site    = "motodle-site-${local.import_account}"
  import_logs    = "motodle-logs-${local.import_account}"
}

# --- S3 ---

import {
  to = aws_s3_bucket.site
  id = local.import_site
}

import {
  to = aws_s3_bucket_public_access_block.site
  id = local.import_site
}

import {
  to = aws_s3_bucket_ownership_controls.site
  id = local.import_site
}

import {
  to = aws_s3_bucket_server_side_encryption_configuration.site
  id = local.import_site
}

import {
  to = aws_s3_bucket_policy.site
  id = local.import_site
}

import {
  to = aws_s3_bucket.logs
  id = local.import_logs
}

import {
  to = aws_s3_bucket_public_access_block.logs
  id = local.import_logs
}

import {
  to = aws_s3_bucket_ownership_controls.logs
  id = local.import_logs
}

import {
  to = aws_s3_bucket_server_side_encryption_configuration.logs
  id = local.import_logs
}

import {
  to = aws_s3_bucket_lifecycle_configuration.logs
  id = local.import_logs
}

import {
  to = aws_s3_bucket_policy.logs
  id = local.import_logs
}

# --- ACM + Route53 ---

import {
  to = aws_acm_certificate.site
  id = "arn:aws:acm:us-east-1:${local.import_account}:certificate/85374950-beb2-4dd7-8fdb-9bbed7046cfc"
}

import {
  for_each = {
    "playmotodle.com"     = "_85d788abe1ef0aa89e459b17acb97c70.playmotodle.com"
    "www.playmotodle.com" = "_5638f1edffc8b5ab176d8f197f73f5d5.www.playmotodle.com"
  }
  to = aws_route53_record.acm_validation[each.key]
  id = "${local.import_zone}_${each.value}_CNAME"
}

import {
  to = aws_route53_record.apex_a
  id = "${local.import_zone}_playmotodle.com_A"
}

import {
  to = aws_route53_record.apex_aaaa
  id = "${local.import_zone}_playmotodle.com_AAAA"
}

import {
  to = aws_route53_record.www_a
  id = "${local.import_zone}_www.playmotodle.com_A"
}

import {
  to = aws_route53_record.www_aaaa
  id = "${local.import_zone}_www.playmotodle.com_AAAA"
}

# --- CloudFront ---

import {
  to = aws_cloudfront_origin_access_control.site
  id = "E2F4R73M9LIU4V"
}

import {
  to = aws_cloudfront_function.www_to_apex
  id = "motodle-www-to-apex"
}

import {
  to = aws_cloudfront_response_headers_policy.site
  id = "3acdc4a6-82cc-47e8-b7e0-cdf556345e7c"
}

import {
  to = aws_cloudfront_cache_policy.immutable
  id = "8ca230ee-020e-455f-b00b-32d7cf3d90e1"
}

import {
  to = aws_cloudfront_cache_policy.short
  id = "e8114160-0316-4960-9b61-5767d3f2689d"
}

import {
  to = aws_cloudfront_cache_policy.html
  id = "e61ff1c4-80dc-46d2-8ea9-15c265cbe777"
}

import {
  to = aws_cloudfront_distribution.site
  id = "E2YJHE1Q9IYIZW"
}

# --- Deploy role ---

import {
  to = aws_iam_role.deploy
  id = "motodle-github-deploy"
}

import {
  to = aws_iam_role_policy.deploy
  id = "motodle-github-deploy:motodle-deploy"
}

# --- Access logs (us-east-1) ---

import {
  to = aws_cloudwatch_log_delivery_source.cf
  id = "motodle-cf-access-logs"
}

import {
  to = aws_cloudwatch_log_delivery_destination.cf_s3
  id = "motodle-cf-logs-s3"
}

import {
  to = aws_cloudwatch_log_delivery.cf_to_s3
  id = "YjW9jwRq8LbvIcsD"
}

# --- Alarms (us-east-1) ---

import {
  to = aws_sns_topic.alerts
  id = "arn:aws:sns:us-east-1:${local.import_account}:motodle-alerts"
}

# Only when ALERT_EMAIL is set, like the resource itself.
import {
  for_each = nonsensitive(var.alert_email == null) ? {} : { email = 0 }
  to       = aws_sns_topic_subscription.alerts_email[each.value]
  id       = "arn:aws:sns:us-east-1:${local.import_account}:motodle-alerts:d567f093-857f-45eb-932d-e46106ace9d6"
}

import {
  to = aws_cloudwatch_metric_alarm.cf_5xx
  id = "motodle-cloudfront-5xx"
}

import {
  to = aws_cloudwatch_metric_alarm.cf_4xx
  id = "motodle-cloudfront-4xx"
}
